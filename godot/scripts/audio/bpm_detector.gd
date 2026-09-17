class_name BpmDetector
extends RefCounted
## Lightweight offline BPM estimate (Phaser MusicManager.analyzeBPM).
## WAV: parse PCM directly. MP3/OGG: decode via ffmpeg → mono s16le (fallback 120).


static func from_file(path: String) -> float:
	## Entry point for any supported import format (wav/mp3/ogg).
	if path.is_empty() or not FileAccess.file_exists(path):
		return 120.0
	var ext := path.get_extension().to_lower()
	match ext:
		"wav":
			return from_wav_file(path)
		"mp3", "ogg", "oga":
			return from_compressed_file(path)
		_:
			return 120.0


static func from_wav_file(path: String) -> float:
	if not FileAccess.file_exists(path):
		return 120.0
	# Prefer Godot importer when available (res://), else raw PCM parse.
	if path.begins_with("res://"):
		var loaded := load(path)
		if loaded is AudioStreamWAV:
			return from_wav_stream(loaded as AudioStreamWAV)
	return from_wav_bytes(FileAccess.get_file_as_bytes(path))


static func from_wav_stream(stream: AudioStreamWAV) -> float:
	if stream == null:
		return 120.0
	var data := stream.data
	if data.is_empty():
		return 120.0
	var sample_rate := float(stream.mix_rate)
	var channels := 2 if stream.stereo else 1
	var bytes_per := 2 * channels # 16-bit
	if stream.format == AudioStreamWAV.FORMAT_8_BITS:
		bytes_per = channels
	elif stream.format == AudioStreamWAV.FORMAT_IMA_ADPCM:
		return 120.0
	return _estimate(data, sample_rate, channels, bytes_per, stream.format == AudioStreamWAV.FORMAT_8_BITS)


static func from_wav_bytes(bytes: PackedByteArray) -> float:
	if bytes.size() < 44:
		return 120.0
	# RIFF header
	if bytes[0] != 0x52 or bytes[1] != 0x49: # "RI"
		return 120.0
	var channels := bytes.decode_u16(22)
	var sample_rate := float(bytes.decode_u32(24))
	var bits := bytes.decode_u16(34)
	var data_offset := 44
	# Find "data" chunk if not at 36.
	var i := 12
	while i + 8 < bytes.size():
		var id := String.chr(bytes[i]) + String.chr(bytes[i + 1]) + String.chr(bytes[i + 2]) + String.chr(bytes[i + 3])
		var size := bytes.decode_u32(i + 4)
		if id == "data":
			data_offset = i + 8
			break
		i += 8 + size
	var pcm := bytes.slice(data_offset)
	var bytes_per := int(bits / 8) * maxi(channels, 1)
	return _estimate(pcm, sample_rate, channels, bytes_per, bits <= 8)


static func from_compressed_file(path: String) -> float:
	## Phaser decodeAudioData parity: expand MP3/OGG to PCM, then peak-interval BPM.
	var abs_in := _absolute_path(path)
	if abs_in.is_empty() or not FileAccess.file_exists(abs_in):
		return 120.0
	if OS.execute("ffmpeg", ["-version"], [], true, true) != 0:
		push_warning("BpmDetector: ffmpeg missing; MP3/OGG BPM defaults to 120")
		return 120.0
	var sample_rate := 22050.0
	var abs_out := "/tmp/_godot_bpm_%d_%d.s16" % [Time.get_ticks_msec(), randi()]
	var args: PackedStringArray = PackedStringArray([
		"-y",
		"-i", abs_in,
		"-f", "s16le",
		"-ac", "1",
		"-ar", str(int(sample_rate)),
		"-t", "45",
		"-loglevel", "error",
		abs_out,
	])
	var output: Array = []
	var code := OS.execute("ffmpeg", args, output, true, true)
	if code != 0 or not FileAccess.file_exists(abs_out):
		push_warning("BpmDetector: ffmpeg decode failed for %s" % path)
		return 120.0
	var pcm := FileAccess.get_file_as_bytes(abs_out)
	DirAccess.remove_absolute(abs_out)
	if pcm.is_empty():
		return 120.0
	return _estimate(pcm, sample_rate, 1, 2, false)


static func _absolute_path(path: String) -> String:
	if path.begins_with("user://") or path.begins_with("res://"):
		return ProjectSettings.globalize_path(path)
	return path


static func _estimate(pcm: PackedByteArray, sample_rate: float, channels: int, bytes_per: int, is_8bit: bool) -> float:
	if sample_rate < 1.0 or bytes_per <= 0 or pcm.size() < bytes_per * 64:
		return 120.0
	var frame_count := int(pcm.size() / bytes_per)
	# Energy envelope with ~10ms hop.
	var hop := maxi(1, int(sample_rate * 0.01))
	var window := maxi(hop, int(sample_rate * 0.02))
	var energies: PackedFloat32Array = PackedFloat32Array()
	var max_e := 0.0
	var f := 0
	while f + window < frame_count:
		var e := 0.0
		for k in window:
			var idx := (f + k) * bytes_per
			var sample := 0.0
			if is_8bit:
				sample = (float(pcm[idx]) - 128.0) / 128.0
			else:
				sample = float(pcm.decode_s16(idx)) / 32768.0
			e += sample * sample
		energies.append(e)
		if e > max_e:
			max_e = e
		f += hop
	if energies.is_empty() or max_e <= 0.0:
		return 120.0
	var threshold := max_e * 0.55
	var min_dist := int((sample_rate * 0.28) / hop) # ~214 BPM ceiling
	var peaks: Array[int] = []
	var last := -min_dist
	for i in energies.size():
		if energies[i] >= threshold and i - last >= min_dist:
			peaks.append(i)
			last = i
	if peaks.size() < 6:
		return 120.0
	var intervals: Array[int] = []
	for p in range(1, peaks.size()):
		intervals.append(peaks[p] - peaks[p - 1])
	intervals.sort()
	var median := intervals[intervals.size() / 2]
	if median <= 0:
		return 120.0
	var bpm := 60.0 * sample_rate / (float(median) * float(hop))
	# Fold double/half tempo into dance range.
	while bpm < 70.0:
		bpm *= 2.0
	while bpm > 200.0:
		bpm *= 0.5
	return clampf(roundf(bpm), 60.0, 200.0)
