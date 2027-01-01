// --- CHAT MESSAGE PARSING ---
const formatMsg = (chat) => {
  if (!chat) return [];

  const valueInRow = chat.split(/\r?\n|\r|\n/g);
  return valueInRow.map(splitAmountDesc).filter((value) => !!value);
};

const TUKANG_TAG_RE = /#tukang\b/i;

function splitTukangRows(parsedValues) {
  const keepRows = [];
  const tukangRows = [];
  parsedValues.forEach((value) => {
    if (TUKANG_TAG_RE.test(value.raw || value.desc || '')) tukangRows.push(value);
    else keepRows.push(value);
  });
  return { keepRows, tukangRows };
}

const removeUnusedStr = (str) => {
  const splitted = str.trim().split(': ');
  return splitted.length > 1 ? splitted[1] : splitted[0];
};

const splitAmountDesc = (str) => {
  let amount = 0;
  let amountStr = '';
  let desc = '';

  if (!str) return null;

  let splitStr = removeUnusedStr(str).split(' ');
  if (splitStr.length < 2) return null;

  try {
    amountStr = splitStr.shift();
    amount = parseFloat(amountStr.replace('k', '').replace(',', '.'));
    if (amountStr.includes('k')) amount *= 1000;
    if (isNaN(amount)) return null;
  } catch (e) {
    console.error('error formatting', { amountStr, str }, e);
    amount = 0;
  }
  desc = splitStr.join(' ');

  return {
    amount,
    amountStr,
    desc,
    raw: str.trim()
  };
};

// --- SHEET ROW TRANSFORMATION ---
const prepareForSheetRows = (parsedValues, date, photoFileId=null) => {
  // date, amount, desc
  return parsedValues.map((value, idx) => {
    // const formattedDate = new Date(date * 1000).toLocaleString();
    const formattedDate = Utilities.formatDate(
      new Date(date * 1000),
      Session.getScriptTimeZone(),
      'yyyy-MM-dd'
    );
    // const formattedDate = Utilities.formatDate(new Date(date * 1000), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');

    const categoryStr = mapCategoryByDescription(value.amount, value.desc);
    let photoLink = '';
    let hasBreakDown = '';

    if (idx === 0 && photoFileId) {
      const previewUrl = process.env.NEXT_PUBLIC_BASE_URL + '/photo?file_id=' + photoFileId;
      photoLink = `=HYPERLINK("${previewUrl}", "Lihat Foto")`;
      // @TODO(albert): udah breakdown kalo valid nota nya
      hasBreakDown = 'Udah breakdown';
    }

    return [formattedDate, value.amount, value.desc, categoryStr, hasBreakDown, photoLink];
  });
};

function mapCategoryByDescription(amount = 0, desc = '') {
  const { categories, tagRules } = EXPENSE_CATEGORY_CONFIG;
  let finalCategory = amount < 0 ? categories.BelanjaSerumah : '';

  tagRules.forEach(({ tag, category }) => {
    if (desc.includes(tag)) finalCategory = categories[category];
  });

  return finalCategory;
}

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 0
  }).format(amount);
};

const generateChatSummary = (parsedValues) => {
  let positiveSum = 0;
  let negativeSum = 0;

  parsedValues.forEach((value) => {
    if (value.amount > 0) {
      positiveSum += value.amount;
    } else {
      negativeSum += value.amount;
    }
  });

  const reply = [
    'Noted. Ringkasan:',
    'Minus: **' + formatCurrency(negativeSum) + '**',
    'Plus: *' + formatCurrency(positiveSum) + '*',
    'Data Masuk: ' + parsedValues.length
  ].join('\n');

  return reply;
};

// --- TELEGRAM ATTACHMENT EXTRACTION ---
const getTextAndPhotoId = (message) => {
  let text = message?.text;
  let photoFileId = null;
  let photos = [];

  if (message?.photo?.length > 0) {
    photos = message.photo;
    text = message?.caption;
  }

  if (message?.document?.length > 0) {
    photos = message.document;
    text = message?.caption;
  }

  if (photos.length > 0) {
    const selectedPhoto = message.photo.sort((a, b) => b.file_size - a.file_size)[0];
    photoFileId = selectedPhoto.file_id;
  }

  return { text, photoFileId };
};
