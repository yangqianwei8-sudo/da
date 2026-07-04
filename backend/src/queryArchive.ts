// 查询包含"快速100"的档案
import { prisma } from './lib/prisma.js';

async function queryArchive() {
  try {
    const archives = await prisma.archive.findMany({
      where: {
        OR: [
          { archiveNo: { contains: '快速100', mode: 'insensitive' } },
          { title: { contains: '快速100', mode: 'insensitive' } },
          { keywords: { contains: '快速100', mode: 'insensitive' } },
          { summary: { contains: '快速100', mode: 'insensitive' } },
        ],
      },
      include: {
        category: true,
        project: true,
        orgUnit: true,
      },
    });

    if (archives.length === 0) {
      console.log('未找到包含"快速100"的档案');
    } else {
      console.log(`找到 ${archives.length} 条匹配的档案：\n`);
      archives.forEach((archive) => {
        console.log(`档案编号: ${archive.archiveNo}`);
        console.log(`标题: ${archive.title}`);
        console.log(`分类: ${archive.category?.name || '未知'}`);
        console.log(`项目: ${archive.project?.name || '未知'}`);
        console.log(`创建日期: ${archive.createdDate}`);
        console.log('---');
      });
    }
  } catch (error) {
    console.error('查询错误:', error);
  } finally {
    await prisma.$disconnect();
  }
}

queryArchive();

