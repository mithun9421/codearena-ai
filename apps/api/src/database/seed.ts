/**
 * Database seeder - run with: pnpm --filter api db:seed
 */
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { UserEntity } from '../users/user.entity';
import { ProblemEntity } from '../problems/problem.entity';
import { TestCaseEntity } from '../problems/test-case.entity';
import { UserRole, SubscriptionTier, Difficulty } from '@codearena/shared-types';

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432'),
  database: process.env.POSTGRES_DB || 'codearena',
  username: process.env.POSTGRES_USER || 'codearena',
  password: process.env.POSTGRES_PASSWORD || 'codearena_secret',
  entities: [UserEntity, ProblemEntity, TestCaseEntity],
  synchronize: true,
});

async function seed() {
  await AppDataSource.initialize();
  console.log('Connected to database');

  // Admin user
  const userRepo = AppDataSource.getRepository(UserEntity);
  const existing = await userRepo.findOne({ where: { email: 'admin@codearena.dev' } });

  if (!existing) {
    const admin = userRepo.create({
      email: 'admin@codearena.dev',
      password: await bcrypt.hash('Admin123!', 12),
      name: 'Admin',
      role: UserRole.ADMIN,
      subscription: SubscriptionTier.ENTERPRISE,
    });
    await userRepo.save(admin);
    console.log('✓ Admin user created (admin@codearena.dev / Admin123!)');
  }

  // Sample problems
  const problemRepo = AppDataSource.getRepository(ProblemEntity);
  const tcRepo = AppDataSource.getRepository(TestCaseEntity);

  const problems = [
    {
      title: 'Two Sum',
      slug: 'two-sum',
      description: `<p>Given an array of integers <code>nums</code> and an integer <code>target</code>, return <em>indices of the two numbers such that they add up to target</em>.</p>
<p>You may assume that each input would have <strong>exactly one solution</strong>, and you may not use the same element twice.</p>
<h3>Constraints</h3>
<ul>
  <li><code>2 &lt;= nums.length &lt;= 10^4</code></li>
  <li><code>-10^9 &lt;= nums[i] &lt;= 10^9</code></li>
  <li><code>-10^9 &lt;= target &lt;= 10^9</code></li>
</ul>`,
      difficulty: Difficulty.EASY,
      tags: ['Array', 'Hash Table'],
      timeLimit: 2000,
      memoryLimit: 256,
      testCases: [
        { input: '2\n2 7 11 15\n9', expectedOutput: '0 1', isHidden: false },
        { input: '2\n3 2 4\n6', expectedOutput: '1 2', isHidden: false },
        { input: '2\n3 3\n6', expectedOutput: '0 1', isHidden: true },
      ],
    },
    {
      title: 'Valid Parentheses',
      slug: 'valid-parentheses',
      description: `<p>Given a string <code>s</code> containing just the characters <code>'('</code>, <code>')'</code>, <code>'{'</code>, <code>'}'</code>, <code>'['</code> and <code>']'</code>, determine if the input string is valid.</p>
<p>An input string is valid if:</p>
<ol>
  <li>Open brackets must be closed by the same type of brackets.</li>
  <li>Open brackets must be closed in the correct order.</li>
  <li>Every close bracket has a corresponding open bracket of the same type.</li>
</ol>`,
      difficulty: Difficulty.EASY,
      tags: ['String', 'Stack'],
      timeLimit: 1000,
      memoryLimit: 128,
      testCases: [
        { input: '()', expectedOutput: 'true', isHidden: false },
        { input: '()[]{} ', expectedOutput: 'true', isHidden: false },
        { input: '(]', expectedOutput: 'false', isHidden: false },
        { input: '([)]', expectedOutput: 'false', isHidden: true },
        { input: '{[]}', expectedOutput: 'true', isHidden: true },
      ],
    },
    {
      title: 'Binary Search',
      slug: 'binary-search',
      description: `<p>Given an array of integers <code>nums</code> which is sorted in ascending order, and an integer <code>target</code>, write a function to search <code>target</code> in <code>nums</code>. If <code>target</code> exists, return its index. Otherwise, return <code>-1</code>.</p>
<p>You must write an algorithm with <code>O(log n)</code> runtime complexity.</p>`,
      difficulty: Difficulty.EASY,
      tags: ['Array', 'Binary Search'],
      timeLimit: 1000,
      memoryLimit: 128,
      testCases: [
        { input: '[-1,0,3,5,9,12]\n9', expectedOutput: '4', isHidden: false },
        { input: '[-1,0,3,5,9,12]\n2', expectedOutput: '-1', isHidden: false },
        { input: '[5]\n5', expectedOutput: '0', isHidden: true },
      ],
    },
    {
      title: 'Longest Substring Without Repeating Characters',
      slug: 'longest-substring-without-repeating',
      description: `<p>Given a string <code>s</code>, find the length of the <strong>longest substring</strong> without repeating characters.</p>
<h3>Constraints</h3>
<ul>
  <li><code>0 &lt;= s.length &lt;= 5 * 10^4</code></li>
  <li><code>s</code> consists of English letters, digits, symbols and spaces.</li>
</ul>`,
      difficulty: Difficulty.MEDIUM,
      tags: ['Hash Table', 'String', 'Sliding Window'],
      timeLimit: 2000,
      memoryLimit: 256,
      testCases: [
        { input: 'abcabcbb', expectedOutput: '3', isHidden: false },
        { input: 'bbbbb', expectedOutput: '1', isHidden: false },
        { input: 'pwwkew', expectedOutput: '3', isHidden: false },
        { input: '', expectedOutput: '0', isHidden: true },
      ],
    },
    {
      title: 'Merge Sort',
      slug: 'merge-sort',
      description: `<p>Implement merge sort. Given an array of <code>n</code> integers, sort it using the merge sort algorithm and output the sorted array.</p>
<h3>Input</h3>
<p>First line: n (number of elements)<br>Second line: space-separated integers</p>
<h3>Output</h3>
<p>Space-separated sorted integers</p>`,
      difficulty: Difficulty.MEDIUM,
      tags: ['Sorting', 'Divide and Conquer'],
      timeLimit: 2000,
      memoryLimit: 256,
      testCases: [
        { input: '5\n38 27 43 3 9', expectedOutput: '3 9 27 38 43', isHidden: false },
        { input: '3\n1 2 3', expectedOutput: '1 2 3', isHidden: false },
        { input: '1\n42', expectedOutput: '42', isHidden: true },
      ],
    },
  ];

  for (const p of problems) {
    const existing = await problemRepo.findOne({ where: { slug: p.slug } });
    if (!existing) {
      const problem = await problemRepo.save(
        problemRepo.create({
          title: p.title,
          slug: p.slug,
          description: p.description,
          difficulty: p.difficulty,
          tags: p.tags,
          timeLimit: p.timeLimit,
          memoryLimit: p.memoryLimit,
          isActive: true,
        }),
      );

      await tcRepo.save(
        p.testCases.map((tc, i) =>
          tcRepo.create({
            problemId: problem.id,
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            isHidden: tc.isHidden,
            order: i,
          }),
        ),
      );

      console.log(`✓ Problem created: ${p.title}`);
    }
  }

  console.log('\nSeed complete!');
  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
