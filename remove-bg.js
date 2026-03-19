const fs = require('fs');
const path = require('path');
const { removeBackground } = require('@imgly/background-removal');

const inputPath = path.join(__dirname, 'assets', '3.png');
const outputPath = path.join(__dirname, 'assets', 'CampusConnect3.png');

(async () => {
  try {
    const input = fs.readFileSync(inputPath);
    const { data } = await removeBackground(input);
    fs.writeFileSync(outputPath, data);
    console.log('Background removed successfully!');
  } catch (err) {
    console.error('Error removing background:', err);
  }
})();
