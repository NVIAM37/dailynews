import fs from 'fs';
import path from 'path';

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(file => {
    let fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      walkDir(fullPath, callback);
    } else {
      callback(fullPath);
    }
  });
}

walkDir('c:/Users/LENOVO/Desktop/final/client/src', (filePath) => {
  if (filePath.endsWith('.jsx') || filePath.endsWith('.js')) {
    let content = fs.readFileSync(filePath, 'utf8');
    if (content.includes('._id')) {
      // Safely replace something._id with (something._id || something.id) using a simple Regex
      // Actually, we can just replace '._id' with '.id' everywhere since MongoDB is GONE!
      let newContent = content.replace(/\._id/g, '.id');
      
      // Let's also replace {_id} with {id} if it exists in destructurings
      newContent = newContent.replace(/\{ _id \}/g, '{ id }');
      newContent = newContent.replace(/\{_id\}/g, '{id}');
      newContent = newContent.replace(/\{ _id,/g, '{ id,');
      newContent = newContent.replace(/, _id \}/g, ', id }');
      
      fs.writeFileSync(filePath, newContent, 'utf8');
      console.log(`Updated: ${filePath}`);
    }
  }
});
