import { Bot, Context, GrammyError, HttpError } from 'grammy';
import 'dotenv/config';
import { hydrate, HydrateFlavor } from '@grammyjs/hydrate';
import {
  generateCaption,
  MediaTypes,
  parseMessage,
  PostConfig,
  resetPost,
  sendWelcomeMessage,
  showPost,
} from './utils';
import {
  defaultKeyboard,
  inProcessKeyboard,
  keyboardActionsByData,
} from './keyboards';
import {
  ADMIN_IDS,
  CHANNEL_ID,
  COMMAND_LIST,
  EDIT_MESSAGE,
  SUBMIT_ERROR_MESSAGE,
  SUBMIT_SUCCESS_MESSAGE,
} from './constants';

const BOT_API_KEY = process.env.BOT_API_KEY || '';

const userPosts = new Map<number, PostConfig>();

const getUserPost = (userId: number): PostConfig => {
  if (!userPosts.has(userId)) {
    userPosts.set(userId, {
      description: '',
      media: '',
      mediaType: MediaTypes.None,
      link: '',
      hashtags: '',
    });
  }

  return userPosts.get(userId)!;
};

console.log(`Bot starting/restarted at ${new Date().toISOString()}`);

const bot = new Bot<HydrateFlavor<Context>>(BOT_API_KEY);

bot.use(hydrate());

bot.api.setMyCommands(COMMAND_LIST);

bot.command('start').filter(
  (ctx) => !!ctx.from && ADMIN_IDS.includes(ctx.from.id),
  async (ctx) => {
    const userPost = getUserPost(ctx.from?.id || 0);
    resetPost(userPost);

    await sendWelcomeMessage(ctx);
  },
);

bot.callbackQuery(keyboardActionsByData.Create, async (ctx) => {
  await ctx.callbackQuery.message?.editText(EDIT_MESSAGE, {
    reply_markup: inProcessKeyboard,
    parse_mode: 'HTML',
  });
  await ctx.answerCallbackQuery();
});

bot.callbackQuery(keyboardActionsByData.Cancel, async (ctx) => {
  const userPost = getUserPost(ctx.from.id);
  resetPost(userPost);

  await sendWelcomeMessage(ctx);
  await ctx.answerCallbackQuery();
});

bot.callbackQuery(keyboardActionsByData.Submit, async (ctx) => {
  const userPost = getUserPost(ctx.from.id);

  if (userPost.mediaType === MediaTypes.None) {
    await ctx.reply(SUBMIT_ERROR_MESSAGE);
  } else {
    userPost.mediaType === MediaTypes.Photo
      ? bot.api.sendPhoto(CHANNEL_ID, userPost.media, {
          caption: generateCaption(userPost),
          parse_mode: 'HTML',
        })
      : bot.api.sendVideo(CHANNEL_ID, userPost.media, {
          caption: generateCaption(userPost),
          parse_mode: 'HTML',
        });

    await ctx.reply(SUBMIT_SUCCESS_MESSAGE, {
      reply_markup: defaultKeyboard,
    });
    resetPost(userPost);
  }

  await ctx.answerCallbackQuery();
});

bot.on(['message:text', 'message:media']).filter(
  (ctx) => ADMIN_IDS.includes(ctx.from.id),
  async (ctx) => {
    const userPost = getUserPost(ctx.from.id);
    const mediaId =
      ctx.message.video?.file_id || ctx.message.photo?.[0].file_id || '';

    if (mediaId) {
      userPost.media = mediaId;
      userPost.mediaType = ctx.message.video
        ? MediaTypes.Video
        : MediaTypes.Photo;
    }

    const message = ctx.message.text || '';

    const { description, googleMapsLink, hashtags } = parseMessage(message);

    userPost.description = description || userPost.description;
    userPost.hashtags = hashtags || userPost.hashtags;
    userPost.link = googleMapsLink || userPost.link;

    await showPost(ctx, userPost);
  },
);

bot.catch((err) => {
  const ctx = err.ctx;
  console.error(`Error while handling update ${ctx.update.update_id}:`);
  const e = err.error;
  if (e instanceof GrammyError) {
    console.error('Error in request:', e.description);
  } else if (e instanceof HttpError) {
    console.error('Could not contact Telegram:', e);
  } else {
    console.error('Unknown error:', e);
  }
});

bot.start();
