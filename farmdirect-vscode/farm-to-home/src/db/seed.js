import { hashPassword } from '../utils/auth.js';

export function seedDatabase(db) {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (existing.count > 0) return;

  const pwd = hashPassword('farm123');
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  db.exec('BEGIN');
  try {
    const addUser = db.prepare(
      `INSERT INTO users (name, email, password_hash, role, phone, location_label, lat, lng)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    // --- Customers ---
    const aaravId = addUser.run('Aarav Mehta','aarav@farmdirect.local',pwd,'customer','+91 98450 11223','Indiranagar, Bengaluru',12.9784,77.6408).lastInsertRowid;
    const priyaId  = addUser.run('Priya Nair','priya@farmdirect.local',pwd,'customer','+91 98451 44556','Bandra, Mumbai',19.0596,72.8295).lastInsertRowid;
    const rahulId  = addUser.run('Rahul Sharma','rahul@farmdirect.local',pwd,'customer','+91 98452 77889','Connaught Place, New Delhi',28.6315,77.2167).lastInsertRowid;
    const meenaId  = addUser.run('Meena Iyer','meena@farmdirect.local',pwd,'customer','+91 98453 33221','Velachery, Chennai',12.9815,80.2180).lastInsertRowid;

    // --- Farmers ---
    const kavithaId = addUser.run('Kavitha Gowda','kavitha@farmdirect.local',pwd,'farmer','+91 99001 23456','Varthur, Bengaluru',12.9428,77.7435).lastInsertRowid;
    const rameshId  = addUser.run('Ramesh Reddy','ramesh@farmdirect.local',pwd,'farmer','+91 99002 34567','Devanahalli, Bengaluru',13.195,77.697).lastInsertRowid;
    const lakshmiId = addUser.run('Lakshmi Narayana','lakshmi@farmdirect.local',pwd,'farmer','+91 99003 45678','Kanakapura Road, Bengaluru',12.8235,77.5152).lastInsertRowid;
    const vikramId  = addUser.run('Vikram Shetty','vikram@farmdirect.local',pwd,'farmer','+91 99004 56789','HSR Layout, Bengaluru',12.9121,77.6446).lastInsertRowid;
    const sureshId  = addUser.run('Suresh Patil','suresh@farmdirect.local',pwd,'farmer','+91 99005 11223','Nashik, Maharashtra',19.9975,73.7898).lastInsertRowid;
    const anandId   = addUser.run('Anand Kumar','anand@farmdirect.local',pwd,'farmer','+91 99006 22334','Noida, Uttar Pradesh',28.5355,77.3910).lastInsertRowid;
    const raniId    = addUser.run('Rani Devi','rani@farmdirect.local',pwd,'farmer','+91 99007 33445','Howrah, West Bengal',22.5958,88.2636).lastInsertRowid;
    const gopaldId  = addUser.run('Gopal Das','gopal@farmdirect.local',pwd,'farmer','+91 99008 44556','Coimbatore, Tamil Nadu',11.0168,76.9558).lastInsertRowid;
    const fatimahId = addUser.run('Fatimah Shaikh','fatimah@farmdirect.local',pwd,'farmer','+91 99009 55667','Pune, Maharashtra',18.5204,73.8567).lastInsertRowid;
    const mohanId   = addUser.run('Mohan Rao','mohan@farmdirect.local',pwd,'farmer','+91 99010 66778','Gachibowli, Hyderabad',17.4401,78.3489).lastInsertRowid;

    const addFarm = db.prepare(
      `INSERT INTO farms (owner_id,name,tagline,story,avatar_emoji,accent_color,address,city,lat,lng,
         practices_json,pickup_slots_json,delivery_radius_km,delivery_fee_paise,rating,review_count,verified)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    );

    // 1 Bengaluru — Sahyadri Organic (Kavitha)
    const f1 = addFarm.run(kavithaId,'Sahyadri Organic Collective',
      'Dawn-harvested greens, heirloom tomatoes & native roots',
      'A 6-acre family-run natural farm near Varthur growing zero-pesticide leafy greens, country tomatoes, and cold-pressed oils. Everything is harvested after 5:30 AM on the day of delivery.',
      '🌿','#1F4D36','Survey 42, Varthur-Gunjur Road','Bengaluru',12.9428,77.7435,
      JSON.stringify(['Zero-Pesticide','Cow-Dung Compost','Dawn Harvested']),
      JSON.stringify(['Tomorrow · 7:00 AM – 9:00 AM','Tomorrow · 5:00 PM – 7:00 PM','Saturday · 8:00 AM – 11:00 AM']),
      25,3500,4.9,142,1
    ).lastInsertRowid;

    // 2 Bengaluru — Nandi Valley Orchard (Ramesh)
    const f2 = addFarm.run(rameshId,'Nandi Valley Orchard',
      'Tree-ripened mangoes, guavas, papayas & farm-fresh roots',
      'Third-generation orchard at the base of Nandi Hills. We let fruits ripen naturally without carbide or wax, and invite families for weekend farm walks.',
      '🥭','#B8521E','Plot 18, Nandi Cross Road, Devanahalli','Bengaluru Rural',13.195,77.697,
      JSON.stringify(['Carbide-Free','Rainwater Fed','Farm Visits Open']),
      JSON.stringify(['Tomorrow · 8:00 AM – 10:30 AM','Sunday · 7:30 AM – 12:00 PM']),
      35,5000,4.8,98,1
    ).lastInsertRowid;

    // 3 Bengaluru — Kaveri Heritage Dairy (Lakshmi)
    const f3 = addFarm.run(lakshmiId,'Kaveri Heritage Dairy & Apiary',
      'A2 Hallikar milk, bilona ghee, raw forest honey & free-range eggs',
      'Pasture-raised native Hallikar cows and ethical forest-edge beehives along Kanakapura Road. Milk is chilled in glass bottles within 30 minutes of milking.',
      '🥛','#2B5B6C','Kaggalipura Village, Kanakapura Road','Bengaluru',12.8235,77.5152,
      JSON.stringify(['A2 Native Cows','Glass Bottled','Raw Unfiltered Honey']),
      JSON.stringify(['Tomorrow · 6:30 AM – 8:30 AM','Tomorrow · 4:30 PM – 6:30 PM']),
      25,4000,4.9,176,1
    ).lastInsertRowid;

    // 4 Bengaluru — HSR Hydro & Microgreens (Vikram)
    const f4 = addFarm.run(vikramId,'HSR Hydro & Microgreens Studio',
      'Crisp pesticide-free basil, arugula, strawberries & salad bowls',
      'Clean-water indoor greenhouse inside HSR Layout delivering hyper-local living herbs, baby spinach, and sweet strawberries within hours of cutting.',
      '🍓','#7A3E48','19th Main, Sector 2, HSR Layout','Bengaluru',12.9121,77.6446,
      JSON.stringify(['Hydroponic Clean-Water','Zero Soil Residue','2-Hour Fresh']),
      JSON.stringify(['Today · 5:00 PM – 7:30 PM','Tomorrow · 9:00 AM – 12:00 PM','Tomorrow · 4:00 PM – 7:00 PM']),
      15,2500,4.7,84,1
    ).lastInsertRowid;

    // 5 Nashik, Maharashtra — Suresh (grapes, onions, pomegranate)
    const f5 = addFarm.run(sureshId,'Nashik Vineyard & Vegetable Farm',
      'Seedless grapes, pomegranates, onions & fresh tomatoes from wine country',
      'Located in the grape and wine belt of Nashik, our 10-acre farm grows premium table grapes, vibrant pomegranates, and the famous Nashik red onions without synthetic pesticides.',
      '🍇','#5C2D91','Survey 101, Dindori Road, Nashik','Nashik',19.9975,73.7898,
      JSON.stringify(['Grape Belt Grown','Low-Spray','Soil-Tested']),
      JSON.stringify(['Tomorrow · 7:00 AM – 11:00 AM','Saturday · 6:00 AM – 12:00 PM']),
      40,6000,4.7,63,1
    ).lastInsertRowid;

    // 6 Noida, UP — Anand (wheat flour, desi ghee, seasonal vegetables)
    const f6 = addFarm.run(anandId,'Gangetic Plains Organic Farm',
      'Stone-ground atta, desi ghee, seasonal sabzi from the fertile Gangetic belt',
      'Multi-generation farming family from Noida supplying freshly stone-ground wheat atta, A2 desi cow ghee, and seasonal vegetables like karela, lauki, and tinda grown on alluvial soil.',
      '🌾','#8B6914','Village Chhalera, Sector 44, Noida','Noida',28.5355,77.3910,
      JSON.stringify(['Stone-Ground Atta','Gangetic Alluvial Soil','Desi Cow']),
      JSON.stringify(['Tomorrow · 6:00 AM – 9:00 AM','Tomorrow · 4:00 PM – 6:30 PM']),
      30,4500,4.6,47,1
    ).lastInsertRowid;

    // 7 Kolkata — Rani (hilsa accompaniments, mustard oil, greens, fish-pond veggies)
    const f7 = addFarm.run(raniId,'Sundarbans Delta Organic Garden',
      'Cold-pressed mustard oil, shorshe saag, pumpkin & freshwater veggies',
      'Family-run homestead garden near Howrah growing traditional Bengali vegetables — lal saag, shorshe saag, pumpkin, bottle gourd, drumstick — alongside cold-pressed mustard oil from certified mustard.',
      '🌻','#D4A017','Bagnan Road, Howrah District','Kolkata',22.5958,88.2636,
      JSON.stringify(['Cold-Pressed Mustard Oil','Traditional Bengal Varieties','Pond-Fed']),
      JSON.stringify(['Tomorrow · 7:00 AM – 10:00 AM','Sunday · 6:30 AM – 11:00 AM']),
      25,5500,4.8,55,1
    ).lastInsertRowid;

    // 8 Coimbatore — Gopal (coconut products, banana, turmeric)
    const f8 = addFarm.run(gopaldId,'Nilgiri Foothills Coconut Estate',
      'Fresh coconuts, virgin coconut oil, raw turmeric & Nendran bananas',
      'Third-generation coconut and turmeric estate at the base of the Nilgiris near Coimbatore. Cold-pressed virgin coconut oil, fresh green coconuts, and medicinal-quality raw turmeric.',
      '🥥','#2E7D32','Kinathukadavu Road, Coimbatore','Coimbatore',11.0168,76.9558,
      JSON.stringify(['Virgin Coconut Oil','Nilgiri Foothills','No Synthetic Fertilizer']),
      JSON.stringify(['Tomorrow · 7:30 AM – 10:30 AM','Saturday · 7:00 AM – 1:00 PM']),
      35,5000,4.9,89,1
    ).lastInsertRowid;

    // 9 Pune — Fatimah (organic strawberries, figs, lavender honey)
    const f9 = addFarm.run(fatimahId,'Sahyadri Strawberry & Fig Orchard',
      'Fresh Mahabaleshwar strawberries, Pune figs, wild-harvested honey',
      'Orchard in the Sahyadri foothills near Pune growing chemical-free Mahabaleshwar strawberries, Poona figs, and running traditional beehives for wild-flower honey.',
      '🍓','#C2185B','Panshet Road, Pune','Pune',18.5204,73.8567,
      JSON.stringify(['Chemical-Free','Sahyadri Grown','Wild Honey']),
      JSON.stringify(['Tomorrow · 8:00 AM – 11:00 AM','Tomorrow · 3:00 PM – 6:00 PM']),
      30,5000,4.8,74,1
    ).lastInsertRowid;

    // 10 Hyderabad — Mohan (heritage rice, red chilies, dry fruits)
    const f10 = addFarm.run(mohanId,'Telangana Heritage Grain Farm',
      'Heritage Sona Masoori rice, Guntur red chillies & cold-pressed sesame oil',
      'Direct from the Telangana red-soil belt: hand-sorted Sona Masoori rice, fiery Guntur dry red chillies, and wooden cold-pressed gingelly (sesame) oil — all traceable to our single 20-acre plot.',
      '🌶️','#C62828','Toopran Road, Medak District, Hyderabad','Hyderabad',17.4401,78.3489,
      JSON.stringify(['Heritage Varieties','Red-Soil Grown','Cold-Pressed Sesame']),
      JSON.stringify(['Tomorrow · 6:30 AM – 9:30 AM','Saturday · 7:00 AM – 11:00 AM']),
      40,6000,4.8,61,1
    ).lastInsertRowid;

    // ----------------------------------------------------------------
    // PRODUCTS
    // ----------------------------------------------------------------
    const addProd = db.prepare(
      `INSERT INTO products (farm_id,name,category,description,price_paise,unit,stock_qty,harvest_date,badge,emoji,is_available)
       VALUES (?,?,?,?,?,?,?,?,?,?,1)`
    );

    // Farm 1 — Sahyadri Bengaluru
    const p1 = addProd.run(f1,'Nati Heirloom Tomatoes','Vegetables','Tangy thin-skinned country tomatoes grown without synthetic sprays.',6500,'1 kg',38,today,'Picked Today','🍅').lastInsertRowid;
    const p2 = addProd.run(f1,'Palak (Desi Spinach)','Leafy Greens','Tender morning-cut spinach bunches washed in spring well water.',3500,'250 g bunch',45,today,'Dawn Harvest','🥬').lastInsertRowid;
    addProd.run(f1,'Red Malabar Okra','Vegetables','Crisp ruby-red okra pods rich in fibre, harvested young.',5500,'500 g',24,today,'Organic','🫑');
    addProd.run(f1,'Cold-Pressed Groundnut Oil','Pantry & Oils','Wood-pressed (mara chekku) from rain-fed peanuts.',34000,'1 L bottle',16,yesterday,'Wood-Pressed','🫙');
    addProd.run(f1,'Baby Red Carrots','Vegetables','Sweet crunchy winter carrots pulled fresh with leafy tops.',7000,'500 g',6,today,'Low Stock','🥕');

    // Farm 2 — Nandi Valley
    const p6 = addProd.run(f2,'Tree-Ripened Sindhura Mangoes','Fruits','Naturally ripened on hay beds — zero calcium carbide, juicy aroma.',18000,'1 kg',28,today,'Seasonal Star','🥭').lastInsertRowid;
    addProd.run(f2,'Pink Allahabad Guavas','Fruits','Fragrant pink-fleshed guavas picked right at blush maturity.',9500,'1 kg',30,today,'Carbide-Free','🍈');
    addProd.run(f2,'Red Lady Papaya','Fruits','Sweet whole papaya (~1.2 kg) harvested ripe from the trunk.',8500,'1 piece',18,yesterday,'Sweet & Ripe','🍈');
    addProd.run(f2,'Yelakki Farm Bananas','Fruits','Small fragrant dessert bananas grown on organic mulch.',9000,'1 kg',22,today,'Farm Favorite','🍌');

    // Farm 3 — Kaveri Dairy
    const p10 = addProd.run(f3,'A2 Hallikar Cow Milk','Dairy & Eggs','Unpasteurized-option or gently pasteurized single-origin A2 milk in returnable glass.',9500,'1 L glass bottle',25,today,'6 AM Milking','🥛').lastInsertRowid;
    addProd.run(f3,'Bilona Cultured A2 Ghee','Dairy & Eggs','Slow-churned from curd of grass-fed native cows over earthen flame.',89000,'500 ml jar',12,yesterday,'Small Batch','🧈');
    addProd.run(f3,'Free-Range Country Eggs','Dairy & Eggs','Deep-orange yolks from pasture-foraging hens fed greens and millets.',14000,'6 eggs',20,today,'Free-Range','🥚');
    addProd.run(f3,'Wild Multiflora Forest Honey','Honey & Pantry','Raw, unheated honey harvested sustainably from Western Ghats edges.',42000,'500 g jar',19,yesterday,'Raw & Pure','🍯');

    // Farm 4 — HSR Hydro
    const p14 = addProd.run(f4,'Hydro Strawberries','Fruits','Sweet vertical-farmed berries picked crimson and pesticide-free.',16500,'250 g punnet',14,today,'2-Hr Fresh','🍓').lastInsertRowid;
    addProd.run(f4,'Italian Sweet Basil (Living Pot)','Leafy Greens','Aromatic Genovese basil with roots intact for weeks of freshness.',7500,'1 pot',26,today,'Living Herb','🌱');
    addProd.run(f4,'Peppery Arugula & Kale Mix','Leafy Greens','Triple-washed ready-to-eat gourmet salad greens harvested to order.',11000,'200 g box',18,today,'Ready to Eat','🥗');
    addProd.run(f4,'Radish & Broccoli Microgreens','Leafy Greens','Nutrient-dense 10-day microgreens snipped right before dispatch.',9500,'100 g tray',20,today,'Superfood','🌿');

    // Farm 5 — Nashik Maharashtra
    addProd.run(f5,'Nashik Seedless Green Grapes','Fruits','Crisp table grapes with thin skin from the Nashik vineyard belt.',14000,'1 kg',35,today,'Vineyard Fresh','🍇');
    addProd.run(f5,'Bhagwa Pomegranates','Fruits','Deep-red arils, low-pesticide Bhagwa variety grown in Nashik.',22000,'1 kg',20,today,'Premium Grade','🍎');
    addProd.run(f5,'Red Nashik Onions','Vegetables','Famous Nashik red onions — pungent, storage-grade, farm-direct.',4000,'1 kg',60,yesterday,'Farm Direct','🧅');
    addProd.run(f5,'Country Tomatoes (Desi)','Vegetables','Sun-ripened medium-acidity tomatoes from red-soil raised beds.',5500,'1 kg',40,today,'Desi Variety','🍅');

    // Farm 6 — Noida UP
    addProd.run(f6,'Stone-Ground Wheat Atta','Grains & Flours','Freshly milled chakki atta from non-hybrid wheat — retains bran and germ.',8500,'1 kg bag',30,yesterday,'Chakki Fresh','🌾');
    addProd.run(f6,'Desi Cow A2 Ghee','Dairy & Eggs','Bilona-style ghee from Sahiwal cows grazing on natural pasture.',75000,'500 ml jar',14,yesterday,'Bilona Style','🧈');
    addProd.run(f6,'Karela (Bitter Gourd)','Vegetables','Fresh tender bitter gourd picked at optimal ripeness for minimal bitterness.',4500,'500 g',28,today,'Farm Cut','🫑');
    addProd.run(f6,'Lauki (Bottle Gourd)','Vegetables','Large tender lauki — ideal for dal, kofta, and juice.',3500,'1 piece ~1 kg',22,today,'Morning Picked','🟢');

    // Farm 7 — Kolkata
    addProd.run(f7,'Cold-Pressed Mustard Oil','Pantry & Oils','Kachi ghani (cold-pressed) from certified yellow mustard — sharp authentic taste.',28000,'1 L tin',20,yesterday,'Kachi Ghani','🫙');
    addProd.run(f7,'Lal Saag (Red Amaranth)','Leafy Greens','Vibrant red amaranth leaves — a Bengali kitchen essential, pesticide-free.',3000,'250 g bunch',30,today,'Bengali Classic','🥬');
    addProd.run(f7,'Kumro (Bengali Pumpkin)','Vegetables','Fresh golden-yellow pumpkin with edible seeds from pond-fed beds.',5000,'~1 kg piece',18,yesterday,'Pond Garden','🎃');
    addProd.run(f7,'Shorshe (Mustard Seeds)','Grains & Flours','Whole yellow mustard seeds for homemade mustard paste and pickling.',6000,'500 g bag',25,yesterday,'Bengali Kitchen','🟡');

    // Farm 8 — Coimbatore
    addProd.run(f8,'Fresh Green Coconuts','Fruits','Sweet tender coconuts — rich in electrolyte-rich water and soft malai.',4500,'1 coconut',40,today,'Fresh Cut','🥥');
    addProd.run(f8,'Virgin Coconut Oil (VCO)','Pantry & Oils','Cold-pressed from fresh coconut meat — not copra. Mild fragrant taste.',55000,'500 ml bottle',18,yesterday,'Cold-Pressed VCO','🫙');
    addProd.run(f8,'Raw Turmeric (Manjal)','Spices','Fresh root turmeric with high curcumin — from certified organic beds.',9000,'500 g',22,yesterday,'High Curcumin','🟡');
    addProd.run(f8,'Nendran Bananas','Fruits','Kerala-style large Nendran bananas — perfect for chips, payasam, and eating raw.',12000,'1 kg (3-4 pcs)',15,today,'Kerala Variety','🍌');

    // Farm 9 — Pune
    addProd.run(f9,'Mahabaleshwar Strawberries','Fruits','Grown in Sahyadri foothills — deep red, chemical-free, harvest-day fresh.',18000,'250 g punnet',16,today,'Sahyadri Grown','🍓');
    addProd.run(f9,'Poona Figs (Anjeer)','Fruits','Fresh purple Pune figs — rich in fibre, naturally sweet, pesticide-free.',22000,'250 g box',12,yesterday,'Orchard Fresh','🫐');
    addProd.run(f9,'Wild Sahyadri Honey','Honey & Pantry','Wild-flower honey from Sahyadri hive boxes — raw, unfiltered, cold-extracted.',48000,'500 g jar',10,yesterday,'Raw Wild Honey','🍯');
    addProd.run(f9,'Cherry Tomatoes','Vegetables','Bright sweet cherry tomatoes — great for salads and roasting.',9500,'250 g punnet',25,today,'Sweet & Tangy','🍒');

    // Farm 10 — Hyderabad
    addProd.run(f10,'Sona Masoori Rice','Grains & Flours','Hand-sorted heritage Sona Masoori from Telangana red-soil — aromatic and light.',9500,'1 kg',40,yesterday,'Heritage Grain','🍚');
    addProd.run(f10,'Guntur Dry Red Chillies','Spices','Fiery and aromatic Guntur chillies — sun-dried, no artificial colouring.',11000,'250 g bag',30,yesterday,'Sun-Dried','🌶️');
    addProd.run(f10,'Cold-Pressed Sesame (Gingelly) Oil','Pantry & Oils','Traditional wooden-pressed gingelly oil — nutty, fragrant, traceable to our farm.',38000,'500 ml bottle',18,yesterday,'Wooden Press','🫙');
    addProd.run(f10,'Telangana Black Sesame Seeds','Spices','Naturally black sesame (til) seeds for chutneys, ladoos and health.',7500,'250 g bag',20,yesterday,'Pure Til','⚫');

    // ----------------------------------------------------------------
    // SAMPLE ORDERS
    // ----------------------------------------------------------------
    const addOrder = db.prepare(
      `INSERT INTO orders (order_code,customer_id,farm_id,fulfillment_type,scheduled_slot,
         delivery_address,notes,payment_method,payment_status,payment_ref,
         order_status,subtotal_paise,delivery_fee_paise,total_paise)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    );
    const addItem = db.prepare(
      `INSERT INTO order_items (order_id,product_id,product_name,unit,qty,unit_price_paise,line_total_paise)
       VALUES (?,?,?,?,?,?,?)`
    );

    const o1 = addOrder.run('FD-2041',aaravId,f1,'delivery','Tomorrow · 7:00 AM – 9:00 AM',
      '12th Main, HAL 2nd Stage, Indiranagar, Bengaluru','Leave with security if I am on a call.',
      'upi','paid','UPI-88349201','harvesting',16500,3500,20000).lastInsertRowid;
    addItem.run(o1,p1,'Nati Heirloom Tomatoes','1 kg',2,6500,13000);
    addItem.run(o1,p2,'Palak (Desi Spinach)','250 g bunch',1,3500,3500);

    const o2 = addOrder.run('FD-2038',aaravId,f4,'pickup','Today · 5:00 PM – 7:30 PM',
      '','Bringing my own tote.',
      'card','paid','CARD-5519204','ready',16500,0,16500).lastInsertRowid;
    addItem.run(o2,p14,'Hydro Strawberries','250 g punnet',1,16500,16500);

    const o3 = addOrder.run('FD-2042',priyaId,f9,'pickup','Tomorrow · 8:00 AM – 11:00 AM',
      '','Would love extra cherry tomatoes if available!',
      'cod','pending','','confirmed',18000,0,18000).lastInsertRowid;
    addItem.run(o3,p1,'Mahabaleshwar Strawberries','250 g punnet',1,18000,18000);

    const o4 = addOrder.run('FD-2019',aaravId,f3,'delivery','Completed · Morning Slot',
      '12th Main, HAL 2nd Stage, Indiranagar, Bengaluru','',
      'upi','paid','UPI-77120411','completed',9500,4000,13500).lastInsertRowid;
    addItem.run(o4,p10,'A2 Hallikar Cow Milk','1 L glass bottle',1,9500,9500);

    // ----------------------------------------------------------------
    // SAMPLE CONVERSATIONS
    // ----------------------------------------------------------------
    const addConv = db.prepare(
      `INSERT INTO conversations (customer_id,farm_id,order_id,last_message_at) VALUES (?,?,?,datetime('now'))`
    );
    const addMsg = db.prepare(
      `INSERT INTO messages (conversation_id,sender_id,body,is_read,created_at) VALUES (?,?,?,?,datetime('now',?))`
    );

    const c1 = addConv.run(aaravId,f1,o1).lastInsertRowid;
    addMsg.run(c1,aaravId,'Hi Kavitha! Are the heirloom tomatoes in order FD-2041 ripe enough for rasam tomorrow morning?',1,'-45 minutes');
    addMsg.run(c1,kavithaId,'Namaskara Aarav! Yes, we just tagged the deep-red vine batch for your 7 AM slot. Will tuck in fresh curry leaves too.',0,'-30 minutes');

    const c2 = addConv.run(priyaId,f9,o3).lastInsertRowid;
    addMsg.run(c2,priyaId,'Hello! Can I visit the farm around 9 AM tomorrow to pick up and see the strawberry beds?',0,'-15 minutes');

    const c3 = addConv.run(aaravId,f2,null).lastInsertRowid;
    addMsg.run(c3,aaravId,'Hi Ramesh, when does the next batch of Sindhura mangoes finish ripening?',1,'-2 hours');
    addMsg.run(c3,rameshId,'Fresh lot is ready tomorrow morning — sweet and completely carbide-free. Reserve a 2 kg crate?',1,'-1 hour');

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
