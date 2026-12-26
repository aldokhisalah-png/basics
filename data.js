// Products shown before (or without) the live catalogue. Supabase overrides names, prices, sizes and text.
export const API = 'https://mwlzmpyiendhvebkatfi.supabase.co/rest/v1';
export const KEY = 'sb_publishable_6-Z4ivZdsmcOgtw3LyhXeg_IpiIpggI';

export const DYES = {
  white: { name: 'White', hex: '#efefeb', ground: '#a9c7e8', with: ['navy', 'sand', 'olive'] },
  grey:  { name: 'Grey',  hex: '#a3a6a9', ground: '#d8dcdf', with: ['navy', 'black', 'white'], heather: .45 },
  black: { name: 'Black', hex: '#1b1c1e', ground: '#c3c8cb', with: ['grey', 'white', 'sand'] },
  navy:  { name: 'Navy',  hex: '#1d2c52', ground: '#b3c4db', with: ['white', 'sand', 'grey'] },
  sky:   { name: 'Sky',   hex: '#9dbbdc', ground: '#dfe9f2', with: ['white', 'navy', 'sand'] },
  olive: { name: 'Olive', hex: '#5f6640', ground: '#c9cfb1', with: ['white', 'sand', 'black'] },
  sand:  { name: 'Sand',  hex: '#c7b08a', ground: '#ecdfc8', with: ['white', 'navy', 'wine'] },
  wine:  { name: 'Wine',  hex: '#6f262f', ground: '#e3bab4', with: ['grey', 'navy', 'sand'] },
};

const abc = ['S', 'M', 'L', 'XL', 'XXL'], waist = ['30', '32', '34', '36', '38'];
const p = (id, name, category, price, fabric, about, sizes = abc) => ({ id, name, category, price, fabric, about, sizes, colours: Object.keys(DYES) });
export const PRODUCTS = [
  p('tee', 'Crew tee', 'tops', 4.5, 'Cotton jersey', 'The one you reach for first. Ribbed neck, straight body, sleeves that stop mid-arm.'),
  p('longsleeve', 'Long sleeve tee', 'tops', 5.5, 'Cotton jersey', 'The crew tee with full sleeves and a ribbed cuff that stays where you push it.'),
  p('tank', 'Ribbed tank', 'tops', 3.5, 'Ribbed cotton', 'Close to the body with bound edges. Wear it alone or under everything.'),
  p('polo', 'Polo', 'tops', 7.5, 'Cotton piqué', 'Three buttons, knitted collar, ribbed sleeve. Tidy without trying.'),
  p('shirt', 'Oxford shirt', 'tops', 10.5, 'Cotton oxford', 'A button-up with one chest pocket and a curved hem, so it works tucked or loose.'),
  p('sweatshirt', 'Sweatshirt', 'layers', 10, 'Brushed cotton fleece', 'Ribbed at the neck, cuffs and hem. Soft inside, plain outside.'),
  p('hoodie', 'Hoodie', 'layers', 12.5, 'Brushed cotton fleece', 'A deep hood, a drawcord and a pocket big enough for both hands.'),
  p('overshirt', 'Overshirt', 'layers', 15, 'Cotton twill', 'Heavier than a shirt, lighter than a jacket. Two buttoned chest pockets.'),
  p('chinos', 'Chinos', 'bottoms', 12, 'Cotton twill', 'Straight leg, slant pockets, clean front. Dressed up or down by whatever is above them.', waist),
  p('jeans', 'Jeans', 'bottoms', 14, 'Cotton denim', 'Five pockets, straight leg, contrast stitching and a light fade at the thigh.', waist),
  p('joggers', 'Joggers', 'bottoms', 9.5, 'Brushed cotton fleece', 'Elastic waist, drawcord, ribbed ankle. The sweatshirt’s other half.'),
  p('shorts', 'Shorts', 'bottoms', 7.5, 'Cotton twill', 'Pull-on waist with a drawcord, cut to sit just above the knee.'),
  p('boxers', 'Boxer briefs', 'underneath', 2.5, 'Stretch cotton', 'A soft waistband, a shaped front and a longer leg.'),
  p('socks', 'Crew socks', 'underneath', 1.5, 'Ribbed cotton', 'One pair. Ribbed leg, smooth foot, shaped heel and toe.', ['39–42', '43–46']),
  p('beanie', 'Beanie', 'layers', 4, 'Ribbed knit', 'A deep rib with a fold-up cuff.', ['One size']),
];

// Garment measured flat, in cm: width at the chest or waist, then length. First number is the smallest size.
export const CUT = {
  tee: { at: 'Chest', w: 50.5, dw: 3, l: 69, dl: 2 }, longsleeve: { at: 'Chest', w: 50.5, dw: 3, l: 69, dl: 2 },
  tank: { at: 'Chest', w: 47, dw: 3, l: 70, dl: 2 }, polo: { at: 'Chest', w: 50, dw: 3, l: 68, dl: 2 },
  shirt: { at: 'Chest', w: 52, dw: 3, l: 76, dl: 2 }, sweatshirt: { at: 'Chest', w: 54, dw: 3, l: 66.5, dl: 2 },
  hoodie: { at: 'Chest', w: 54, dw: 3, l: 66.5, dl: 2 }, overshirt: { at: 'Chest', w: 57, dw: 3, l: 73, dl: 2 },
  chinos: { at: 'Waist', w: 38, dw: 2.5, l: 102, dl: 1 }, jeans: { at: 'Waist', w: 38.5, dw: 2.5, l: 103, dl: 1 },
  joggers: { at: 'Waist', w: 37, dw: 3, l: 98.5, dl: 1.5 }, shorts: { at: 'Waist', w: 37, dw: 3, l: 46.5, dl: 1 },
  boxers: { at: 'Waist', w: 32.5, dw: 3, l: 30.5, dl: 1 },
};
export const LINE = { tee: .36, longsleeve: .37, tank: .38, polo: .40, shirt: .39, sweatshirt: .42, hoodie: .56, overshirt: .40 }; // height of the tape on the garment

const label = '#ebe8df';
export const LOOK = id => ({ trim: id === 'jeans' ? '#c08a4a' : label, wash: id === 'jeans' ? 1 : 0 });
export const FUZZY = new Set(['tee', 'longsleeve', 'tank', 'polo', 'sweatshirt', 'hoodie', 'joggers', 'boxers', 'socks', 'beanie']);
export const PAIR = { tops: ['chinos', 'overshirt', 'jeans', 'socks'], layers: ['tee', 'jeans', 'joggers', 'beanie'], bottoms: ['tee', 'shirt', 'sweatshirt', 'socks'], underneath: ['tank', 'joggers', 'socks', 'tee'] };
