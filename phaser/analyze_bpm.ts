import fs from 'fs';
import path from 'path';
import { AudioContext } from 'node-web-audio-api';

const context = new AudioContext();

function analyzeBPM(channelData: Float32Array, sampleRate: number): number {
    try {
        const data = channelData;

        // 1. Simple Low Pass Filter (Moving Average)
        const lowPassData: number[] = [];
        let sum = 0;
        const windowSize = 50;
        for (let i = 0; i < data.length; i++) {
            sum += data[i] * data[i]; // Square
            if (i >= windowSize) sum -= data[i - windowSize] * data[i - windowSize];
            lowPassData.push(sum);
        }

        // 2. Find Peaks (Thresholding)
        const peaks: number[] = [];
        let maxVal = 0;
        for (let val of lowPassData) if (val > maxVal) maxVal = val;

        const threshold = maxVal * 0.8; // Relative threshold
        let lastPeakIndex = 0;
        const minPeakDist = sampleRate * 0.3; // Min 0.3s (200 BPM)

        for (let i = 0; i < lowPassData.length; i++) {
            if (lowPassData[i] > threshold && (i - lastPeakIndex > minPeakDist)) {
                peaks.push(i);
                lastPeakIndex = i;
            }
        }

        // 3. Intervals
        const intervals: number[] = [];
        for (let i = 1; i < peaks.length; i++) {
            intervals.push(peaks[i] - peaks[i - 1]);
        }

        if (intervals.length < 5) return 120;

        intervals.sort((a, b) => a - b);
        const medianInterval = intervals[Math.floor(intervals.length / 2)];
        if (!medianInterval) return 120;

        const bpm = 60 * sampleRate / medianInterval;
        let finalBpm = Math.round(bpm);
        if (finalBpm < 60) finalBpm = 60;
        if (finalBpm > 200) finalBpm = 200;
        return finalBpm;

    } catch (e) {
        console.warn("BPM Analysis Failed", e);
        return 120;
    }
}

async function run() {
    const manifestPath = path.join(process.cwd(), 'public', 'music_manifest.json');
    if (!fs.existsSync(manifestPath)) {
        console.error("Manifest not found:", manifestPath);
        process.exit(1);
    }

    const manifestData = fs.readFileSync(manifestPath, 'utf8');
    const manifest = JSON.parse(manifestData);

    console.log("Starting BPM Analysis...");

    for (const track of manifest) {
        // Only analyze if bpm is missing and it's a file type
        if (!track.bpm && track.file) {
            const audioFilePath = path.join(process.cwd(), 'public', track.file);
            console.log(`Analyzing: ${track.title} (${audioFilePath})`);

            if (fs.existsSync(audioFilePath)) {
                try {
                    const arrayBuffer = fs.readFileSync(audioFilePath).buffer;
                    const audioBuffer = await context.decodeAudioData(arrayBuffer);
                    const channelData = audioBuffer.getChannelData(0);

                    const bpm = analyzeBPM(channelData, audioBuffer.sampleRate);
                    console.log(`  -> Calculated BPM: ${bpm}`);

                    track.bpm = bpm;
                } catch (e) {
                    console.error(`  -> Failed to analyze ${track.file}:`, e);
                }
            } else {
                console.warn(`  -> File not found locally: ${audioFilePath}`);
            }
        }
    }

    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    console.log("Manifest updated successfully!");
    process.exit(0);
}

run();
