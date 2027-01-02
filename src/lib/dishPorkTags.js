// ONE PORK TAG PER DISH NAME (owner "Clear the gaps", 1/2/2027). A swap is stored by its name, so the tag is keyed by name and said once,
// however many playbooks list the dish. Only what the name itself states is `pork` or `notPork`. The two `unstated` lists are names that
// do not say: they keep what the app did before the tags, and wait for the owner's ruling.
export const PORK_TAGS = Object.freeze({
  // The name says pork, ham or bacon.
  pork: Object.freeze([
    'Meatballs (bacon-wrapped, spanakopita)', 'Carved turkey or ham (buffet trays)', 'Carved meats (a spiral ham or a roast)',
    'Collard greens (+ smoked turkey/ham hock)', 'Smoked turkey, ham hocks, or neck bones (to cook the greens)', 'Pork ribs (racks)',
    'Chicharrón (ground pork) for revueltas', 'Bone-in spiral ham', 'The main (ham, roast chicken, or a big vegetarian main)',
    'Spiral ham (sliced, warmed)', 'Pork tenderloin', 'Pork shoulder', 'Smothered pork chops', 'Ground pork + salt', 'Bacon or breakfast sausage',
  ]),
  // The name says turkey, chicken, beef or cheese, and no pork.
  notPork: Object.freeze([
    'Beef short rib (or salmon / mushroom wellington for veg)', 'Chicken for the grill', 'Sliced cheese for the burgers', 'Chicken wings',
    'Beef, chicken or salmon (for a seated dinner — plus a veg main)', 'Rotisserie chicken (plus a vegetarian main)',
    'Beef, chicken or salmon (for a seated meal — plus a veg main)', 'Chicken (legs/thighs/quarters)',
    'Whole chicken or cut-up fryer pieces (the main)', 'BBQ chicken (bone-in pieces)', 'Chicken for the doro wat', 'Beef for the key sega wat',
    'Bone-in chicken', 'Turkey (whole bird, or breast for a small table)', 'Stock for the gravy (chicken or turkey, a 32 oz carton)',
    'Turkey (whole bird, or a breast for a small table)', 'A jar of turkey gravy (the backup)', 'Roast chicken thighs', 'Bone-in chicken thighs',
    'Turkey burgers', 'Chicken drumsticks', 'Roast chicken', 'Whole chicken halved', 'Turkey dogs', 'Baked chicken thighs', 'Rotisserie chicken',
    'Smoked turkey wings', 'Whole chicken cut up', 'Turkey sausage', 'Chicken thighs instead of whole chicken',
    'Beef stew chunks instead of whole cuts', 'Chicken mole instead of beef', 'Buffet-style rice + beans + chicken', 'Baked chicken',
    'Jollof rice with chicken', 'Turkey',
  ]),
  // Does not say. Held OFF a halal or kosher table, as before.
  unstatedHeld: Object.freeze([
    'Hot dogs', 'Ballpark snacks (hot dogs, peanuts, Cracker Jack)', 'Ribs (racks)', 'Sausage links', 'Smoked sausage / hot links',
    'Half-smokes (the DC sausage — split & griddled)', 'Smoked sausage / andouille', 'Smoked sausage (kielbasa / andouille)',
    'Stuffing or dressing (bread cubes or a boxed mix, stock, aromatics; sausage or none)',
    'Ballpark-brand hot dogs only, skip the peanuts/Cracker Jack', 'Hot dogs only', 'Kielbasa',
    // Charcuterie (owner, 1/2/2027): set aside for these tables; the host can add it back.
    'Charcuterie board (dips, crackers)', 'Charcuterie / cured meats', 'Fruit cups (mini sandwiches, charcuterie)',
    'Charcuterie for the grazing station', 'Charcuterie', 'Charcuterie (shrimp, dips)',
    'Cured meats (charcuterie)', 'Charcuterie (skewers, fruit)', 'Grocery charcuterie pack',
    'Costco charcuterie kit', 'Charcuterie / pre-cut finger foods (cheese, cured meats, olives, veggie cups)',
    'Charcuterie / finger foods (cheese, cured meats, crackers, veggie cups, dips)',
  ]),
  // Does not say. OFFERED to a halal or kosher table, as before.
  unstatedOpen: Object.freeze([
    'Burger patties', 'Meatballs (mini quiche)', 'Wings', 'Wings (the warm protein)', 'Meatballs', 'Smoked brisket (whole packer)',
    'Seated Latino dinner (caterer per-plate, e.g. mole, carne asada, arroz, frijoles, tortillas)', 'Oxtail', 'Frozen wings',
    'Grocery deli meatball tray', 'Costco/Sam\'s jumbo wing tray', 'Costco frozen meatballs', 'Drumsticks',
    'Grilled proteins (chicken, or a pizza order)', 'Jerk chicken (or fish, gumbo, jambalaya)',
  ]),
});

const BY_NAME = new Map(Object.entries(PORK_TAGS).flatMap(([tag, names]) => names.map((n) => [n, tag])));
/** 'pork' | 'notPork' | 'unstatedHeld' | 'unstatedOpen', or null for a name the data does not list (her own words). */
export const porkTagOf = (name) => BY_NAME.get(String(name || '').trim()) || null;
