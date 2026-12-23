const latestDate = '2026-12-23';

const title = document.getElementById('title');
const languageButton = document.getElementById('languageButton');
const languageFlag = document.getElementById('languageFlag');
const languageCode = document.getElementById('languageCode');
const fromLabel = document.getElementById('fromLabel');
const fromButton = document.getElementById('fromButton');
const toLabel = document.getElementById('toLabel');
const toButton = document.getElementById('toButton');
const amountInput = document.getElementById('amount');
const result = document.getElementById('result');
const swapButton = document.getElementById('swapButton');
const swapIcon = document.getElementById('swapIcon');
const rateLabel = document.getElementById('rateLabel');
const rateText = document.getElementById('rate');
const dateInput = document.getElementById('date');
const picker = document.getElementById('picker');
const pickerTitle = document.getElementById('pickerTitle');
const closeButton = document.getElementById('closeButton');
const search = document.getElementById('search');
const list = document.getElementById('list');

let language = 'id';
let fromCountry = 'US';
let toCountry = 'ID';
let amount = 100;
let date = latestDate;
let rateHistory = [];
let pickerType = '';
let rotation = 0;

function formatNumber(number, options) {
  return new Intl.NumberFormat(language + '-u-nu-latn', options).format(number);
}

function hasNoCents(currency) {
  if (currency === 'IDR') return true;
  const format = new Intl.NumberFormat('en', { style: 'currency', currency });
  return format.resolvedOptions().maximumFractionDigits === 0;
}

function getDecimals(number, currency) {
  if (number > 0 && number < 0.1) {
    return { maximumSignificantDigits: 3 };
  }
  const isRound = Math.abs(number - Math.round(number)) < 0.005;
  if (isRound || (hasNoCents(currency) && number >= 1)) {
    return { maximumFractionDigits: 0 };
  }
  return { minimumFractionDigits: 2, maximumFractionDigits: 2 };
}

function formatMoney(number, currency) {
  let decimals = getDecimals(number, currency);
  if (number >= 1 && number < 1000) {
    decimals = { maximumFractionDigits: 2 };
  }
  const text = formatNumber(number, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 0,
    ...decimals
  });
  return text.replace(/^(\D+)\s(?=\d)/, '$1');
}

function getName(type, code) {
  return new Intl.DisplayNames([language], { type }).of(code) || code;
}

function convert(number) {
  const from = countries[fromCountry];
  const to = countries[toCountry];
  return (number / rates[from]) * rates[to];
}

function getDecimalSeparator() {
  return formatNumber(1.5).replace(/\d/g, '');
}

function readAmount(text) {
  const separators = text.match(/[.,]/g) || [];
  const isThousands = /^[1-9]\d{0,2}[.,]\d{3}$/.test(text);

  if (separators.length > 1) {
    const last = Math.max(text.lastIndexOf('.'), text.lastIndexOf(','));
    const allSame = separators.every(separator => separator === separators[0]);
    const whole = text.slice(0, last).replace(/[.,]/g, '');
    const rest = text.slice(last + 1);
    text = allSame ? whole + rest : whole + '.' + rest;
  } else if (isThousands && separators[0] !== getDecimalSeparator()) {
    text = text.replace(/[.,]/, '');
  } else {
    text = text.replace(',', '.');
  }

  return Math.min(parseFloat(text) || 0, 999999999999);
}

function resizeText(element, text) {
  const size = element.clientWidth / (Math.max(text.length, 1) * 0.585);
  element.style.fontSize = Math.max(14, Math.min(36, size)) + 'px';
}

function getStartingAmount(currency) {
  const rate = rates[currency];
  if (rate >= 1000) return 500000;
  if (rate >= 100) return 10000;
  if (rate >= 15) return 1000;
  return 100;
}

function save() {
  const settings = { language, fromCountry, toCountry, amount };
  try {
    localStorage.setItem('kursflip-settings', JSON.stringify(settings));
  } catch (error) {
    return;
  }
}

function load() {
  try {
    const settings = JSON.parse(localStorage.getItem('kursflip-settings'));
    if (!settings) return;
    if (languages[settings.language]) language = settings.language;
    if (countries[settings.fromCountry]) fromCountry = settings.fromCountry;
    if (countries[settings.toCountry]) toCountry = settings.toCountry;
    if (settings.amount >= 0) amount = settings.amount;
  } catch (error) {
    return;
  }
}

function showResult() {
  const from = countries[fromCountry];
  const to = countries[toCountry];
  const converted = convert(amount);
  const text = formatNumber(converted, getDecimals(converted, to));

  result.textContent = text;
  resizeText(result, text);
  resizeText(amountInput, amountInput.value);

  let base = 1;
  while (convert(base) < 0.1 && base < 1000000) {
    base *= 10;
  }
  rateText.textContent = `${formatNumber(base)} ${from} = ${formatMoney(convert(base), to)}`;
  save();
}

function showAmount() {
  amountInput.value = formatNumber(amount, { maximumFractionDigits: 2 });
  showResult();
}

function showFlag(element, code) {
  const codes = Object.keys(languages);
  const position = codes.indexOf(code) / (codes.length - 1);
  element.style.backgroundPosition = `0 ${position * 100}%`;
}

function showCurrency(button, country) {
  const currency = countries[country];
  button.querySelector('.circle').textContent = country;
  button.querySelector('.code').textContent = currency;
  button.setAttribute('aria-label', `${getName('region', country)}, ${currency}`);
}

function showDate() {
  const [year, month, day] = date.split('-').map(Number);
  const format = new Intl.DateTimeFormat(language + '-u-ca-gregory-nu-latn', { dateStyle: 'medium' });
  const text = format.format(new Date(year, month - 1, day));
  dateInput.setAttribute('aria-label', `${languages[language].rate}: ${text}`);
  if (document.activeElement !== dateInput) dateInput.value = date;
}

function showPage() {
  const text = languages[language];

  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';

  title.textContent = text.title;
  fromLabel.textContent = text.from;
  toLabel.textContent = text.to;
  rateLabel.textContent = text.rate;
  showFlag(languageFlag, language);
  languageCode.textContent = language.toUpperCase();
  languageButton.setAttribute('aria-label', `${text.chooseLanguage}: ${text.name}`);
  swapButton.setAttribute('aria-label', text.swap);
  closeButton.setAttribute('aria-label', text.close);

  showCurrency(fromButton, fromCountry);
  showCurrency(toButton, toCountry);
  showDate();
  showAmount();
}

function createItem(value, picture, name, detail, code, isSelected) {
  const item = document.createElement('button');
  item.type = 'button';
  item.className = 'item';
  item.dataset.value = value;
  item.setAttribute('aria-pressed', isSelected);

  const label = document.createElement('span');
  label.className = 'name';
  label.textContent = name;
  if (detail) {
    const small = document.createElement('small');
    small.textContent = detail;
    label.append(small);
  }

  item.append(picture, label);
  if (code) item.append(code);
  return item;
}

function getLanguageItems(keyword) {
  return Object.keys(languages)
    .filter(code => {
      const words = `${code} ${languages[code].name} ${getName('language', code)}`;
      return words.toLowerCase().includes(keyword);
    })
    .map(code => {
      const flag = document.createElement('span');
      flag.className = 'flag';
      showFlag(flag, code);
      return createItem(code, flag, languages[code].name, '', '', code === language);
    });
}

function getCountryItems(keyword) {
  const selected = pickerType === 'from' ? fromCountry : toCountry;

  return Object.keys(countries)
    .map(country => ({
      country,
      name: getName('region', country),
      currency: countries[country],
      currencyName: getName('currency', countries[country])
    }))
    .filter(item => Object.values(item).join(' ').toLowerCase().includes(keyword))
    .sort((a, b) => a.name.localeCompare(b.name, language))
    .map(item => {
      const circle = document.createElement('span');
      circle.className = 'circle';
      circle.textContent = item.country;
      return createItem(
        item.country,
        circle,
        item.name,
        item.currencyName,
        item.currency,
        item.country === selected
      );
    });
}

function showList() {
  const keyword = search.value.trim().toLowerCase();
  const items = pickerType === 'language' ? getLanguageItems(keyword) : getCountryItems(keyword);

  if (items.length > 0) {
    list.replaceChildren(...items);
  } else {
    const message = document.createElement('p');
    message.textContent = languages[language].noResults;
    list.replaceChildren(message);
  }
}

function openPicker(type) {
  const text = languages[language];
  pickerType = type;
  pickerTitle.textContent = type === 'language' ? text.chooseLanguage : text.chooseCountry;
  search.value = '';
  search.placeholder = text.search;
  search.setAttribute('aria-label', text.search);

  showList();
  picker.showModal();
  list.querySelector('[aria-pressed="true"]').scrollIntoView({ block: 'center' });
}

function chooseCountry(country) {
  const oldCurrency = countries[fromCountry];

  if (pickerType === 'from') {
    if (country === toCountry) toCountry = fromCountry;
    fromCountry = country;
  } else {
    if (country === fromCountry) fromCountry = toCountry;
    toCountry = country;
  }

  if (countries[fromCountry] !== oldCurrency) {
    amount = getStartingAmount(countries[fromCountry]);
  }
}

function changeDate(newDate) {
  const row = rateHistory.findLast(item => item.date <= newDate) || rateHistory[0];
  date = row.date;
  for (const currency in rates) {
    rates[currency] = Number(row[currency]);
  }
}

async function loadHistory() {
  try {
    const response = await fetch('rates.csv');
    if (!response.ok) return;

    const text = await response.text();
    const [header, ...rows] = text.trim().split('\n').map(line => line.split(','));
    rateHistory = rows.map(row => Object.fromEntries(header.map((name, index) => [name, row[index]])));

    dateInput.min = rateHistory[0].date;
    dateInput.max = rateHistory.at(-1).date;
  } catch (error) {
    return;
  }
}

languageButton.addEventListener('click', () => openPicker('language'));
fromButton.addEventListener('click', () => openPicker('from'));
toButton.addEventListener('click', () => openPicker('to'));
closeButton.addEventListener('click', () => picker.close());
search.addEventListener('input', showList);

picker.addEventListener('click', event => {
  if (event.target === picker) picker.close();
});

list.addEventListener('click', event => {
  const item = event.target.closest('.item');
  if (!item) return;

  if (pickerType === 'language') {
    language = item.dataset.value;
  } else {
    chooseCountry(item.dataset.value);
  }
  picker.close();
  showPage();
});

swapButton.addEventListener('click', () => {
  const converted = convert(amount);
  [fromCountry, toCountry] = [toCountry, fromCountry];

  if (hasNoCents(countries[fromCountry])) {
    amount = Math.round(converted);
  } else {
    amount = Math.round(converted * 100) / 100;
  }

  rotation += 180;
  swapIcon.style.transform = `rotate(${rotation}deg)`;
  showPage();
});

amountInput.addEventListener('focus', () => {
  amountInput.value = amount ? String(amount).replace('.', getDecimalSeparator()) : '';
  resizeText(amountInput, amountInput.value);
  amountInput.select();
});

amountInput.addEventListener('input', () => {
  const text = amountInput.value.replace(/[^\d.,]/g, '').slice(0, 15);
  if (text !== amountInput.value) amountInput.value = text;
  amount = readAmount(text);
  showResult();
});

amountInput.addEventListener('keydown', event => {
  if (event.key === 'Enter') amountInput.blur();
});

amountInput.addEventListener('blur', showAmount);

dateInput.addEventListener('input', () => {
  const newDate = dateInput.value;
  if (!rateHistory.length || !newDate) return;
  if (newDate < dateInput.min || newDate > dateInput.max) return;
  changeDate(newDate);
  showDate();
  showResult();
});

dateInput.addEventListener('blur', () => {
  dateInput.value = date;
});

window.addEventListener('resize', showResult);

load();
showPage();
loadHistory();
