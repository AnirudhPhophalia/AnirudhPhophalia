const fs = require('fs');
const sharp = require('sharp');

function readSvg(fileName) {
  const source = fs.readFileSync(fileName, 'utf8');
  const rootMatch = source.match(/<svg\b([^>]*)>/);
  const closingTag = source.lastIndexOf('</svg>');

  if (!rootMatch || closingTag < rootMatch.index + rootMatch[0].length) {
    throw new Error(`${fileName} does not contain a complete SVG document.`);
  }

  const attributes = rootMatch[1];
  const widthMatch = attributes.match(/\bwidth="([\d.]+)(?:px)?"/);
  const heightMatch = attributes.match(/\bheight="([\d.]+)(?:px)?"/);
  const viewBoxMatch = attributes.match(/\bviewBox="([^"]+)"/);

  if (!widthMatch || !heightMatch || !viewBoxMatch) {
    throw new Error(`${fileName} is missing SVG dimensions or viewBox.`);
  }

  return {
    width: Number(widthMatch[1]),
    height: Number(heightMatch[1]),
    viewBox: viewBoxMatch[1],
    content: source.slice(rootMatch.index + rootMatch[0].length, closingTag),
  };
}

function findGroup(source, expectedTransform) {
  const openingTags = /<g\b[^>]*>/g;
  let opening;

  while ((opening = openingTags.exec(source))) {
    const transform = opening[0].match(/\btransform="([^"]+)"/);
    if (!transform || transform[1] !== expectedTransform) continue;

    const groupTags = /<\/?g\b[^>]*>/g;
    groupTags.lastIndex = openingTags.lastIndex;
    let depth = 1;
    let tag;

    while ((tag = groupTags.exec(source))) {
      depth += tag[0].startsWith('</') ? -1 : 1;
      if (depth === 0) {
        return source.slice(opening.index, groupTags.lastIndex);
      }
    }

    throw new Error(`Could not find the closing group for ${expectedTransform}.`);
  }

  throw new Error(`Activity SVG is missing the ${expectedTransform} group.`);
}

async function main() {
  const activity = readSvg('insights.svg');
  const rank = readSvg('rank.svg');
  const width = 920;
  const rankSize = 64;
  const height = activity.height;
  let activityContent = activity.content;
  const activityFrame = activityContent.match(/<rect\b[^>]*stroke="url\(#borderGradient\)"[^>]*\/>/);

  if (!activityFrame) {
    throw new Error('Could not locate the dashboard card frame.');
  }

  activityContent = activityContent.replace(activityFrame[0], '');
  activityContent = activityContent.replace(
    findGroup(activityContent, 'translate(425, 0)'),
    '',
  );
  activityContent = activityContent.replace(
    findGroup(activityContent, 'translate(0, 64)'),
    '',
  );
  activityContent = activityContent.replace(/<text\b[^>]*>[\s\S]*?<\/text>/g, element => {
    const text = element.replace(/<[^>]+>/g, '').trim();
    return text === 'AnirudhPhophalia' || text === 'Anirudh Phophalia' ? '' : element;
  });

  if (
    activityContent.includes('AnirudhPhophalia')
    || activityContent.includes('Anirudh Phophalia')
    || activityContent.includes('Joined GitHub')
  ) {
    throw new Error('Name or excluded profile text remained in the activity card.');
  }

  const combinedSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="dashboardFrameGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0550ae" />
      <stop offset="100%" stop-color="#1a7f37" />
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="${width}" height="${height}" rx="18" fill="#f6f8fa" />
  <svg x="${(width - activity.width) / 2}" y="0" width="${activity.width}" height="${activity.height}" viewBox="${activity.viewBox}">
    ${activityContent}
    <svg x="22" y="52" width="${rankSize}" height="${rankSize}" viewBox="${rank.viewBox}">
      ${rank.content}
    </svg>
  </svg>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="18" fill="none" stroke="url(#dashboardFrameGradient)" stroke-width="2" />
</svg>`;

  fs.writeFileSync('github-cards.svg', combinedSvg);
  await sharp(Buffer.from(combinedSvg), { density: 300 })
    .png({ compressionLevel: 9 })
    .toFile('github-cards.png');

  console.log(`Created standalone GitHub dashboard (${width}x${height}).`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
