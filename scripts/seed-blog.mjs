import articles from './blog-seed.json' with { type: 'json' };

if (process.argv.includes('--dry-run')) {
  console.log(`Prepared ${articles.length} localized articles.`);
  for (const { locale, path } of articles) console.log(`${locale}: ${path}`);
} else {
  const { PrismaClient } = await import('@prisma/client');
  const database = new PrismaClient();
  try {
    let imported = 0;
    for (const { locale, path, document } of articles) {
      const created = await database.$transaction(async (transaction) => {
        const entry = await transaction.contentEntry.upsert({
          where: { path },
          create: { path, kind: 'article' },
          update: {},
        });
        if (entry.kind !== 'article') throw new Error(`Content type conflict on ${path}`);
        const matches = { entryId: entry.id, locale };
        const result = await transaction.contentTranslation.createMany({
          data: { ...matches, draft: document },
          skipDuplicates: true,
        });
        if (!result.count) return false;
        const translation = await transaction.contentTranslation.findUniqueOrThrow({
          where: { entryId_locale: matches },
        });
        const revision = await transaction.contentRevision.create({
          data: { translationId: translation.id, version: 1, document },
        });
        await transaction.contentTranslation.update({
          where: { id: translation.id },
          data: { publishedRevisionId: revision.id },
        });
        return true;
      });
      if (created) imported++;
    }
    console.log(`Imported ${imported} articles; ${articles.length - imported} already managed.`);
  } finally {
    await database.$disconnect();
  }
}
