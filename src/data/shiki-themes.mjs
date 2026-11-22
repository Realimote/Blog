/**
 * 知遥的代码配色。
 * 亮色用于宣纸 / 青瓷，暗色用于玄墨；只定义语法色，底色由 tokens.css 的 --code-bg 控制。
 */
export const lightTheme = {
  name: 'realimote-light',
  type: /** @type {'light'} */ ('light'),
  settings: [
    { settings: { foreground: '#1c1916', background: '#00000000' } },
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: '#5f5a50' } },
    {
      scope: ['keyword', 'storage', 'storage.type', 'constant.language', 'variable.language'],
      settings: { foreground: '#a3342b' },
    },
    {
      scope: ['string', 'constant.character', 'string.quoted', 'string.template'],
      settings: { foreground: '#1a6840' },
    },
    { scope: ['constant.numeric', 'constant'], settings: { foreground: '#7a5c12' } },
    {
      scope: ['entity.name.function', 'support.function', 'meta.function-call'],
      settings: { foreground: '#275f63' },
    },
    {
      scope: ['entity.name.type', 'entity.name.class', 'support.type', 'support.class', 'entity.name.tag'],
      settings: { foreground: '#6b4c8a' },
    },
    { scope: ['variable', 'variable.other', 'variable.parameter'], settings: { foreground: '#1c1916' } },
    {
      scope: ['punctuation', 'meta.brace', 'keyword.operator'],
      settings: { foreground: '#4a453d' },
    },
    { scope: ['invalid', 'invalid.illegal'], settings: { foreground: '#a3342b' } },
  ],
};

export const darkTheme = {
  name: 'realimote-dark',
  type: /** @type {'dark'} */ ('dark'),
  settings: [
    { settings: { foreground: '#ece5d7', background: '#00000000' } },
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: '#8b857a' } },
    {
      scope: ['keyword', 'storage', 'storage.type', 'constant.language', 'variable.language'],
      settings: { foreground: '#d8574a' },
    },
    {
      scope: ['string', 'constant.character', 'string.quoted', 'string.template'],
      settings: { foreground: '#8fbfa5' },
    },
    { scope: ['constant.numeric', 'constant'], settings: { foreground: '#d6a01d' } },
    {
      scope: ['entity.name.function', 'support.function', 'meta.function-call'],
      settings: { foreground: '#8fb8c7' },
    },
    {
      scope: ['entity.name.type', 'entity.name.class', 'support.type', 'support.class', 'entity.name.tag'],
      settings: { foreground: '#c08eaf' },
    },
    { scope: ['variable', 'variable.other', 'variable.parameter'], settings: { foreground: '#ece5d7' } },
    {
      scope: ['punctuation', 'meta.brace', 'keyword.operator'],
      settings: { foreground: '#b7b0a3' },
    },
    { scope: ['invalid', 'invalid.illegal'], settings: { foreground: '#d8574a' } },
  ],
};
