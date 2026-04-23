import { sequelize } from './server/config/db.js';
import News from './server/models/News.js';

const ALLOWED_CATEGORIES = ['World', 'Voice of space', 'Space news', 'Acadmic news', 'Study Zone', 'Abstract Papers'];

async function migrate() {
  try {
    await sequelize.authenticate();
    console.log('Connected to DB');
    
    const newsArticles = await News.findAll();
    console.log(`Found ${newsArticles.length} articles`);
    let count = 0;
    
    for (const news of newsArticles) {
      let needsUpdate = false;
      
      if (!ALLOWED_CATEGORIES.includes(news.category)) {
        news.category = 'World';
        needsUpdate = true;
      }
      
      const currentTags = news.tags || [];
      const newTags = currentTags.filter(t => [
        'World', 'Voice of space', 'Space news', 'Acadmic news', 'Study Zone', 'Abstract Papers',
        'exclusive', 'breaking', 'analysis', 'opinion'
      ].includes(t));
      
      if (currentTags.length !== newTags.length) {
        news.tags = newTags;
        needsUpdate = true;
      }
      
      if (needsUpdate) {
        await news.save({ validate: false }); // Skip validation just in case during intermediate save, though we are setting valid things
        count++;
      }
    }
    
    console.log(`Migrated ${count} articles.`);
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await sequelize.close();
  }
}

migrate();
