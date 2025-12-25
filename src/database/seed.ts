import { AppDataSource } from '../../data-source';
import { User } from '../user/entities/user.entity';
import { Article } from '../article/entities/article.entity';
import * as bcrypt from 'bcrypt';

async function seed() {
  console.log('Seeding database...');
  await AppDataSource.initialize();
  console.log('Database connection initialized.');

  const userRepository = AppDataSource.getRepository(User);
  const articleRepository = AppDataSource.getRepository(Article);

  try {
    const usersData = [
      {
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
      },
      {
        name: 'Bob',
        email: 'bob@example.com',
        password: 'password456',
      },
      {
        name: 'Charlie',
        email: 'charlie@example.com',
        password: 'password789',
      },
    ];

    const createdUsers: User[] = [];

    for (const userData of usersData) {
      const existingUser = await userRepository.findOneBy({ email: userData.email });
      if (existingUser) {
        console.log(`User ${userData.email} already exists. Skipping.`);
        createdUsers.push(existingUser);
        continue;
      }

      const hashedPassword = await bcrypt.hash(userData.password, 10);
      const newUser = userRepository.create({
        ...userData,
        password: hashedPassword,
      });
      const savedUser = await userRepository.save(newUser);
      createdUsers.push(savedUser);
      console.log(`Created user: ${savedUser.email}`);
    }

        const articlesData = [
          {
            author: { id: createdUsers[0].id },
            title: 'The Future of AI',
            description: 'Exploring the next wave of artificial intelligence.',
            content: 'Content about AI...', 
            publicationDate: new Date('2025-11-10'),
          },
          {
            author: { id: createdUsers[0].id },
            title: 'A Guide to NestJS',
            description: 'A comprehensive guide for beginners.',
            content: 'Content about NestJS...', 
            publicationDate: new Date('2025-12-01'),
          },
          {
            author: { id: createdUsers[0].id },
            title: 'Understanding Quantum Computing',
            description: 'The basics of quantum mechanics in computing.',
            content: 'Content about Quantum Computing...', 
            publicationDate: new Date('2026-01-15'),
          },
          {
            author: { id: createdUsers[1].id },
            title: 'Healthy Cooking Recipes',
            description: 'Simple and delicious recipes for a healthy lifestyle.',
            content: 'Recipes content...', 
            publicationDate: new Date('2025-10-20'),
          },
          {
            author: { id: createdUsers[1].id },
            title: 'Traveling on a Budget',
            description: 'Tips and tricks for seeing the world without breaking the bank.',
            content: 'Travel tips content...', 
            publicationDate: new Date('2025-12-20'),
          },
          {
            author: { id: createdUsers[2].id },
            title: 'The Art of Photography',
            description: 'How to capture stunning photos with any camera.',
            content: 'Photography techniques content...', 
            publicationDate: new Date('2025-11-25'),
          },
          {
            author: { id: createdUsers[2].id },
            title: 'Introduction to Blockchain',
            description: 'Demystifying the technology behind cryptocurrencies.',
            content: 'Blockchain explanation content...', 
            publicationDate: new Date('2026-02-01'),
          },
          {
            author: { id: createdUsers[2].id },
            title: 'Gardening for Beginners',
            description: 'Everything you need to know to start your own garden.',
            content: 'Gardening tips content...', 
            publicationDate: new Date('2026-03-01'),
          },
        ];
    for (const articleData of articlesData) {
        const existingArticle = await articleRepository.findOneBy({ title: articleData.title });
        if (existingArticle) {
            console.log(`Article "${articleData.title}" already exists. Skipping.`);
            continue;
        }

        const newArticle = articleRepository.create(articleData);
        await articleRepository.save(newArticle);
        console.log(`Created article: "${newArticle.title}" for user ID: ${articleData.author.id}`);
    }

    console.log('Database seeding complete.');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await AppDataSource.destroy();
    console.log('Database connection closed.');
  }
}

seed();
