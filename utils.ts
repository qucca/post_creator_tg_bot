import { Context } from 'grammy';
import { defaultKeyboard, inProcessKeyboard } from './keyboards';
import { WELCOME_MESSAGE } from './constants';

const HASHTAG_REGEX = /#([\p{L}\p{N}_]+)/gu;
const GOOGLE_MAPS_REGEX =
  /\bhttps?:\/\/(?:www\.)?(?:google\.com\/maps|maps\.google\.com|goo\.gl\/maps|maps\.app\.goo\.gl)\/[^\s]+/i;

export enum MediaTypes {
  Photo = 'photo',
  Video = 'video',
  None = '',
}

export interface PostConfig {
  description: string;
  media: string;
  mediaType?: MediaTypes;
  link: string;
  hashtags: string;
}

export const generateCaption = (post: PostConfig) => {
  return [
    post.description?.trim(),
    post.link ? `📍 <a href="${post.link}">Location</a>` : null,
    post.hashtags?.trim(),
  ]
    .filter(Boolean)
    .join('\n\n');
};

export const resetPost = (post: PostConfig) => {
  post.description = '';
  post.media = '';
  post.mediaType = MediaTypes.None;
  post.link = '';
  post.hashtags = '';
};

export const sendWelcomeMessage = async (ctx: Context) => {
  await ctx.reply(WELCOME_MESSAGE, {
    reply_markup: defaultKeyboard,
  });
};

export const showPost = async (ctx: Context, post: PostConfig) => {
  if (post.mediaType === MediaTypes.Photo && post.media) {
    await ctx.replyWithPhoto(post.media, {
      reply_markup: inProcessKeyboard,
      parse_mode: 'HTML',
      caption: generateCaption(post),
    });
  } else if (post.mediaType === MediaTypes.Video && post.media) {
    await ctx.replyWithVideo(post.media, {
      reply_markup: inProcessKeyboard,
      parse_mode: 'HTML',
      caption: generateCaption(post),
    });
  } else {
    await ctx.reply(generateCaption(post), {
      reply_markup: inProcessKeyboard,
      parse_mode: 'HTML',
    });
  }
};

const extractFirstGoogleMapsLink = (text: string): string => {
  const match = text.match(GOOGLE_MAPS_REGEX);
  return match ? match[0].replace(/[.,!?)]*$/, '') : '';
};

const extractUniqueHashtags = (text: string): string => {
  const uniqueHashtags = new Set<string>();
  const result: string[] = [];

  let match: RegExpExecArray | null;
  while ((match = HASHTAG_REGEX.exec(text)) !== null) {
    const tag = match[1];
    const key = tag.toLowerCase();

    if (!uniqueHashtags.has(key)) {
      uniqueHashtags.add(key);
      result.push(`#${tag}`);
    }
  }

  return result.join(' ');
};

const extractRestText = (text: string, link: string): string => {
  let rest = text;

  if (link) {
    rest = rest.replace(link, '');
  }

  rest = rest.replace(HASHTAG_REGEX, '');

  return rest.replace(/\s+/g, ' ').trim();
};

export const parseMessage = (text: string) => {
  const googleMapsLink = extractFirstGoogleMapsLink(text);
  const hashtags = extractUniqueHashtags(text);
  const description = extractRestText(text, googleMapsLink);

  return {
    googleMapsLink,
    hashtags,
    description,
  };
};
