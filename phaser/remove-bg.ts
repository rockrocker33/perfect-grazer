import { Jimp } from "jimp";
import path from "path";

const inputPath = process.argv[2];
const outputPath = process.argv[3];

if (!inputPath || !outputPath) {
    console.error("Usage: node remove-bg.js <input> <output>");
    process.exit(1);
}

async function processImage() {
    try {
        const image = await Jimp.read(inputPath);
        const targetColor = { r: 255, g: 0, b: 255, a: 255 }; // #FF00FF

        image.scan(0, 0, image.bitmap.width, image.bitmap.height, (x, y, idx) => {
            const r = image.bitmap.data[idx + 0];
            const g = image.bitmap.data[idx + 1];
            const b = image.bitmap.data[idx + 2];

            // Simple exact match (or close enough)
            // Since it's generated, let's allow a tiny threshold or exact match?
            // Generative AI might have compression artifacts. Let's use a distance check.

            const distance = Math.sqrt(
                Math.pow(r - targetColor.r, 2) +
                Math.pow(g - targetColor.g, 2) +
                Math.pow(b - targetColor.b, 2)
            );

            // Threshold of ~40 for fuzzy match (just in case of compression)
            if (distance < 50) {
                image.bitmap.data[idx + 3] = 0; // Set Alpha to 0
            }
        });

        await image.write(outputPath);
        console.log(`Processed ${inputPath} -> ${outputPath}`);
    } catch (err) {
        console.error(err);
    }
}

processImage();
