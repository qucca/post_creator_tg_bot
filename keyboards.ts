import { InlineKeyboard } from 'grammy';

export enum keyboardActionsByData {
  Create = 'create',
  Submit = 'submit',
  Cancel = 'cancel',
}

export const defaultKeyboard = new InlineKeyboard().text(
  'Create a post',
  keyboardActionsByData.Create,
);
export const inProcessKeyboard = new InlineKeyboard()
  .text('Cancel', keyboardActionsByData.Cancel)
  .text('Submit', keyboardActionsByData.Submit);
