const emojiRegex = /\p{Extended_Pictographic}/gu;
const hashtagRegex = /(^|\s)#[\p{L}\p{N}_-]+/gu;
const anyHashtagRegex = /(^|\s)#[\p{L}\p{N}_-]+/u;
const writedInHashtag = '#WritedIn';
const writedInHashtagRegex = /(^|\s)#writedin(?![\p{L}\p{N}_-])/iu;
const writedInHashtagGlobalRegex = /(^|\s)#writedin(?![\p{L}\p{N}_-])/giu;
const markdownStrongRegex = /\*\*([^*]+)\*\*/g;
const markdownBulletRegex = /^\s*[*]\s+/gm;
const selfIntroRegexes = [
  /^\s*je suis\s+writedin\b.*(?:\r?\n|$)/gim,
  /^\s*je suis\s+(?:une?\s+)?(?:ia|assistant|outil|modele)\b.*(?:\r?\n|$)/gim,
  /^\s*writedin\s+est\s+.*(?:\r?\n|$)/gim,
  /^\s*en tant qu['’]?(?:ia|assistant|outil|modele)\b.*(?:\r?\n|$)/gim,
];

const removeExtraEmojis = (text, maxEmojis) => {
  let count = 0;

  return text.replace(emojiRegex, (emoji) => {
    count += 1;
    return count <= maxEmojis ? emoji : '';
  });
};

const limitLines = (text, options) => {
  const maxLines = options.allowLongPost ? Math.max(options.lineCount, 15) : 10;
  const lines = text
    .split(/\r?\n/)
    .map(line => line.trimEnd())
    .filter((line, index, arr) => line || arr[index - 1]);

  return lines.slice(0, maxLines).join('\n').trim();
};

const ensureWritedInHashtag = (text) => {
  const normalizedPost = text.replace(
    writedInHashtagGlobalRegex,
    (_, prefix) => `${prefix}${writedInHashtag}`
  );

  if (writedInHashtagRegex.test(normalizedPost)) {
    return normalizedPost;
  }

  const separator = anyHashtagRegex.test(normalizedPost) ? ' ' : '\n\n';
  return `${normalizedPost}${separator}${writedInHashtag}`.trim();
};

export const enforceGenerationOptions = (post, options) => {
  let cleanPost = String(post || '').trim();

  selfIntroRegexes.forEach((regex) => {
    cleanPost = cleanPost.replace(regex, '');
  });

  cleanPost = cleanPost
    .replace(markdownStrongRegex, '$1')
    .replace(markdownBulletRegex, '- ');

  if (!options.useEmojis) {
    cleanPost = cleanPost.replace(emojiRegex, '');
  } else {
    cleanPost = removeExtraEmojis(cleanPost, options.maxEmojis);
  }

  if (!options.useHashtags) {
    cleanPost = cleanPost.replace(hashtagRegex, '').replace(/[ \t]+$/gm, '');
  }

  cleanPost = limitLines(cleanPost, options);

  if (options.useHashtags) {
    cleanPost = ensureWritedInHashtag(cleanPost);
  }

  return cleanPost;
};
