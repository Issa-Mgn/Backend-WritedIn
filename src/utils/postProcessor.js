const emojiRegex = /\p{Extended_Pictographic}/gu;
const minEmojis = 2;
const maxEmojis = 10;
const fallbackEmojis = ['\u2728', '\u{1F4A1}', '\u{1F680}', '\u2705', '\u{1F525}', '\u{1F4C8}', '\u{1F4AC}', '\u{1F3AF}', '\u{2708}', '\u{1F389}'];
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

const countEmojis = (text) => text.match(emojiRegex)?.length || 0;

const ensureEmojiRange = (text, requestedMaxEmojis) => {
  const allowedMaxEmojis = Math.min(Math.max(requestedMaxEmojis || maxEmojis, minEmojis), maxEmojis);
  let cleanText = removeExtraEmojis(text, allowedMaxEmojis);
  const emojiCount = countEmojis(cleanText);

  if (emojiCount >= minEmojis) {
    return cleanText;
  }

  const missingEmojis = fallbackEmojis
    .slice(0, Math.min(minEmojis - emojiCount, allowedMaxEmojis - emojiCount))
    .join(' ');

  return `${cleanText.trimEnd()} ${missingEmojis}`.trim();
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
    cleanPost = ensureEmojiRange(cleanPost, options.maxEmojis);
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
