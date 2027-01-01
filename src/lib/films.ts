/** Every finished film on the site, by industry. */
export interface FilmGroup {
  key: string;
  name: string;
  films: [id: string, label: string][];
}

export const GROUPS: FilmGroup[] = [
  {
    key: 'property',
    name: 'Real estate',
    films: [
      ['bluebay', 'Vizag Property Finder, Blue Bay Beach Corridor'],
      ['subhakari', 'Vizag Property Finder, Subhakari flats'],
      ['greenfields', 'Vizag Property Finder, Green Fields'],
      ['vaibhav', 'Vizag Property Finder, Vaibhav Residency'],
      ['peram', 'Vizag Property Finder, Peram layout'],
      ['vmrda', 'Vizag Property Finder, VMRDA plots'],
      ['highway', 'Vizag Property Finder, highway flats'],
      ['chro', 'CHRO Properties'],
      ['royalcity', 'Vizag Property Finder, Royal City'],
      ['flats', 'Vizag Property Finder, 3 BHK flats'],
      ['vpf', 'Vizag Property Finder, Avenue Plantation'],
      ['p-twintown', 'Twin Town'],
    ],
  },
  {
    key: 'water',
    name: 'Water purifiers',
    films: [
      ['r-christmas', 'Ralla, Our kind of Christmas'],
      ['r-taste', 'Ralla, Why does it taste like this?'],
      ['r-source', 'Ralla, Know your water source'],
      ['r-reviews', 'Ralla, Checking reviews'],
      ['r-customer', 'Ralla, A customer answers'],
      ['r-walk', 'Ralla, Office walk'],
      ['founder', 'Ralla, The founder speaks'],
      ['r-reasons', 'Ralla, Reasons to buy'],
      ['r-night', 'Ralla, A night in the city'],
      ['r-launch', 'Ralla, Launch teaser'],
      ['r-trust', 'Ralla, See the water'],
      ['dussehra', 'Ralla, Dussehra'],
      ['r-abhiram', 'Ralla, Abhiram’s story'],
      ['r-pooja', 'Ralla, Ayudha Pooja'],
      ['abhi', 'Ralla, A customer story'],
      ['r-diwali', 'Ralla, Diwali'],
      ['r-deepa', 'Ralla, Right in front of you'],
      ['r-tds', 'Ralla, What is TDS?'],
    ],
  },
  {
    key: 'icepops',
    name: 'Ice pops',
    films: [
      ['fomo1', 'FOMO Icepops, how did we end up here'],
      ['fomo2', 'FOMO Icepops, sugar'],
      ['fomo7', 'FOMO Icepops, ten'],
      ['fomo6', 'FOMO Icepops, all these days we played around'],
      ['fomo5', 'FOMO Icepops, in the next years'],
      ['fomo3', 'FOMO Icepops, why sugar became normal'],
      ['fomo4', 'FOMO Icepops, our generation'],
    ],
  },
  { key: 'food', name: 'Cafes', films: [['hyse', 'HySe Cafe']] },
  {
    key: 'craft',
    name: 'Handmade',
    films: [
      ['m-pottery', 'The Pottery Project'],
      ['mewmii', 'Mewmii Crafts'],
    ],
  },
  {
    key: 'shipping',
    name: 'Shipping',
    films: [
      ['dista', 'Dista, the late tablets'],
      ['l-ep1', 'Dista, episode 1'],
    ],
  },
  {
    key: 'events',
    name: 'Communities',
    films: [
      ['c-books', 'Ground Zero, Founders Books & Brew'],
      ['c-drive6', 'Ground Zero, cleanup drive 6'],
      ['groundzero', 'Ground Zero, cleanup drive 5'],
      ['c-drive4', 'Ground Zero, cleanup drive 4'],
      ['c-walk', 'Ground Zero, women entrepreneurs walk'],
    ],
  },
  { key: 'wedding', name: 'Weddings', films: [['w-date', 'Save the date']] },
];

export const group = (key: string): FilmGroup => GROUPS.find((g) => g.key === key)!;
