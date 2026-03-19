const sharp = require('sharp');
const path = require('path');

const inputPath = path.join(__dirname, 'assets', 'CampusConnect1.png');
const outputPath = path.join(__dirname, 'assets', 'CampusConnect3.png');

sharp(inputPath)
  .resize(8192, 8192) // Resize to 8192 x 8192
  .toFile(outputPath, (err, info) => {
    if (err) {
      console.error('Error resizing image:', err);
    } else {
      console.log('Image resized successfully:', info);
    }
  });
