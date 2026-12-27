// Gera as imagens (OpenAI) e os sons (ElevenLabs) que ainda não existem em web/public.
// Uso: node --env-file="$HOME/.claude.env" tools/assets.mjs [parte do nome]
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { execFileSync, spawnSync } from 'node:child_process'

const root = new URL('../web/', import.meta.url)
const only = (process.argv[2] ?? '').split(',')
const audioBudget = Number(process.env.AUDIO_BUDGET ?? 4500) // créditos da ElevenLabs por execução

const look = 'Stylised low-poly 3D look with flat shaded facets and chunky simple shapes, like a comedic indie video game. Palette of deep aubergine shadows, bottle green, mustard lamplight and bone white. No text, no letters, no numbers, no watermark.'
const portrait = `Funny oil portrait painting that fills the whole canvas edge to edge, no frame. ${look}`
const texture = 'Seamless tileable texture, perfectly flat front view, even lighting, no shadows, no perspective, no text.'

const images = {
  capa: { model: 'gpt-image-2.6-sunburst', size: '1536x864', width: 1536, prompt: `Interior of a haunted mansion hall at night. On the right side, a very tall, lanky, clumsy masked villain in a long raincoat is caught mid-fall, tripping on a wrinkled rug, his lantern flying. Three small floppy rag-doll characters with googly eyes hide badly: one behind a curtain with feet showing, one under a table, one inside a half open wardrobe. A big grandfather clock near midnight in the background. The left 40 percent of the image is dark, empty wall with very little detail. ${look}` },
  // O hotel na neve
  'papel-recepcao': { size: '1024x1024', width: 512, prompt: `${texture} Old alpine hotel wallpaper in deep teal green with small mustard pine trees and tiny crossed skis, very regular. Low contrast, dark.` },
  'papel-hospede': { size: '1024x1024', width: 512, prompt: `${texture} Cheap old hotel bedroom wallpaper in dusty brick red with cream snowflakes that subtly look like surprised faces. Low contrast, dark.` },
  'papel-restaurante': { size: '1024x1024', width: 512, prompt: `${texture} Old alpine restaurant wallpaper in dark mustard brown with thin plaid lines and tiny cheese wedges. Low contrast, dark.` },
  'parede-toras': { size: '1024x1024', width: 512, prompt: `${texture} Wall of stacked round horizontal log cabin timber in warm dark honey brown, with a few knots that look like sleepy eyes, low-poly painterly style.` },
  'parede-servico': { size: '1024x1024', width: 512, prompt: `${texture} Hotel basement wall of old painted bricks, upper part faded cream and lower part dull teal, chipped paint, dim. Low contrast.` },
  carpete: { size: '1024x1024', width: 512, prompt: `${texture} Ugly old hotel corridor carpet seen from directly above, dark wine red with a bold retro geometric pattern of mustard hexagons and teal dots. Low contrast, worn.` },
  'tapete-neve': { size: '1024x1024', width: 512, prompt: `${texture} Hand knitted nordic wool rug seen from directly above, deep blue with bone white snowflakes and small penguins in rows.` },
  'quadro-montanha': { size: '1024x1024', width: 512, prompt: `Funny oil landscape painting that fills the whole canvas edge to edge, no frame: a dramatic snowy mountain at dusk that clearly looks like a giant sleeping face with a big nose, and one tiny lost skier upside down in the snow. ${look}` },
  'quadro-gerente': { size: '1024x1024', width: 512, prompt: `Portrait of a stern hotel manager with a very tall forehead, tiny glasses and a huge bunch of keys, a parrot sits on his head and he pretends not to notice. ${portrait}` },
  'quadro-yeti': { size: '1024x1024', width: 512, prompt: `Portrait of a shy fluffy white yeti wearing a bow tie, blinded by the camera flash, one hand in front of his face. ${portrait}` },
  'quadro-cozinheira': { size: '1024x1024', width: 512, prompt: `Portrait of a proud hotel cook hugging an enormous wheel of cheese like a baby, with one tear of joy. ${portrait}` },
  'papel-hall': { size: '1024x1024', width: 512, prompt: `${texture} Old mansion damask wallpaper in dark bottle green, ornaments subtly shaped like sleepy cartoon eyes. Low contrast.` },
  'papel-biblioteca': { size: '1024x1024', width: 512, prompt: `${texture} Old mansion wallpaper in dark plum with thin vertical mustard stripes and tiny key motifs. Low contrast.` },
  piso: { size: '1024x1024', width: 512, prompt: `${texture} Worn dark walnut herringbone parquet floor seen from directly above, low-poly painterly style.` },
  'papel-quarto': { size: '1024x1024', width: 512, prompt: `${texture} Old mansion bedroom wallpaper in dusty rose brown with faded bouquets that subtly look like grumpy faces. Low contrast, dark.` },
  'papel-cozinha': { size: '1024x1024', width: 512, prompt: `${texture} Old kitchen wall tiles in dark bottle green and off-white, small chipped squares, a few cracked, dim. Low contrast.` },
  'parede-porao': { size: '1024x1024', width: 512, prompt: `${texture} Damp cellar wall of big irregular dark grey-purple stones with a little moss, low-poly painterly style. Low contrast.` },
  'parede-sotao': { size: '1024x1024', width: 512, prompt: `${texture} Attic wall of rough vertical dark wooden planks with knots and old nails, low-poly painterly style. Low contrast.` },
  'piso-azulejo': { size: '1024x1024', width: 512, prompt: `${texture} Checkered old tile floor in dark aubergine and dirty bone white, worn and cracked, seen from directly above, low-poly painterly style.` },
  'piso-pedra': { size: '1024x1024', width: 512, prompt: `${texture} Cellar floor of large worn dark flagstones seen from directly above, low-poly painterly style. Low contrast.` },
  tapete: { size: '1024x1024', width: 512, prompt: `${texture} Persian style mansion carpet in wine red and mustard, simple bold geometric shapes, low-poly painterly style.` },
  'retrato-condessa': { size: '1024x1024', width: 640, prompt: `An overly dramatic countess with a gigantic hairdo that has a bird nest in it, holding a cat that looks far more important than her. ${portrait}` },
  'retrato-general': { size: '1024x1024', width: 640, prompt: `A pompous general with a moustache so long it needs two tiny pillows, wearing his medals on his pyjamas. ${portrait}` },
  'retrato-mordomo': { size: '1024x1024', width: 640, prompt: `A sweating butler looking extremely guilty, badly hiding a candelabra behind his back. ${portrait}` },
  poema: { size: '1024x1024', width: 640, prompt: `A night garden with an owl, a big moon, an old key and a rose, all four large and clearly readable. ${portrait}` },
}

// Referências para os modelos 3D do Tripo. Partem da capa, para o modelo sair igual a ela, e ficam fora de web/public.
const guest = (who) => ({ from: 'public/img/capa.jpg', prompt: `Character model reference for 3D modelling and rigging: one new character, alone, in exactly the same art style, materials and googly eyes as the floppy rag-doll characters in this image. ${who} An adult with a chunky rag-doll body: big head, big round googly eyes, short torso, simple mitten-like hands with a thumb. Full body from the top of the head to the shoes, seen exactly from the front at eye level, standing upright and symmetrical in a relaxed A-pose: straight arms held 45 degrees away from the body and touching nothing, open empty hands, straight legs slightly apart with a clearly visible gap between them. Clothes stay close to the body and end above the knees, so arms and legs are fully visible. Plain flat light grey background, soft even light, no cast shadow. Stylised low-poly 3D look with flat shaded facets and chunky simple shapes. No text, no letters.` })
// Móveis que se mexem. Ponteiros, pêndulo e cuco são desenhados no código, por isso o relógio vem vazio.
const furniture = (what) => ({ from: 'public/img/capa.jpg', prompt: `Prop reference for 3D modelling: one single piece of furniture, alone, in exactly the same art style, wood, metal and colours as the furniture in this image. ${what} Slightly crooked and funny, as if built by a clumsy carpenter, but sturdy, with thick chunky parts. The whole object is visible with a margin around it, seen exactly from the front at eye level, no perspective, standing straight. Plain flat light grey background, soft even light, no cast shadow, no floor. Stylised low-poly 3D look with flat shaded facets and chunky simple shapes. No characters, no hands, no faces, no text, no letters, no numbers.` })
// Peças de pegar e de mexer, repetidas pela casa. O que o código desenha por cima (chama, discos, chaves, lâmpada) fica fora.
const prop = (what) => ({ from: 'public/img/capa.jpg', prompt: `Prop reference for 3D modelling: one single object, alone, in exactly the same art style, materials and colours as the objects in this image. ${what} A little crooked and funny, but sturdy, made of few big chunky facets. The whole object is visible with a margin around it, seen exactly from the front at eye level, orthographic, no perspective, standing straight. Plain flat light grey background, soft even light, no cast shadow, no floor. Stylised low-poly 3D look with flat shaded facets and chunky simple shapes. No characters, no hands, no faces, no text, no letters, no numbers.` })
// Os móveis do hotel na neve. Aqui cabem cara e mão, porque são a piada de alguns deles; o branco pede fundo mais escuro, para o contorno aparecer.
const lodge = (what, { size = '1536x1024', ground = 'light grey' } = {}) => ({ from: 'public/img/capa.jpg', size, prompt: `Prop reference for 3D modelling: one single object, alone, in exactly the same art style, wood, metal and colours as the furniture in this image, for a cheap old ski hotel. ${what} A little crooked and funny, as if built by a clumsy carpenter, but sturdy, with thick chunky parts and few big facets. The whole object is visible with a margin around it, seen exactly from the front at eye level, orthographic, no perspective, standing straight. Plain flat ${ground} background, soft even light, no cast shadow, no floor, no wall. Stylised low-poly 3D look with flat shaded facets and chunky simple shapes. No text, no letters, no numbers, no signs, no labels.` })
// A lateral sai da referência: as vistas que o Tripo gera para móvel vêm giradas e se contradizem.
const sideOf = (name, what, { size, ground = 'light grey' } = {}) => ({ from: `../modelos/${name}/referencia.png`, size, prompt: `Orthographic side elevation, for 3D modelling, of exactly the same object as in this image: same height, same proportions, same colours, same facets. The object is rotated exactly 90 degrees, so only its flat side is visible in pure profile, with no perspective and nothing of the front face visible. ${what} Same height in the frame and same margins as in this image. Plain flat ${ground} background, soft even light, no cast shadow, no floor. No text.` })
const references = {
  'modelos/turista/referencia': guest('A clueless woman tourist who thought this was a hotel with a pool: a pink flamingo swim ring tight around her waist, a huge floppy straw beach hat, a pink flowered shirt, white shorts, sunburnt nose, socks with sandals. Main colour hot pink.'),
  'modelos/atriz/referencia': guest('A washed-up drama queen actress, a woman: an enormous mustard yellow turban with a big jewel, a short mustard feather boa tight around her neck, a mustard sequin dress ending above the knees, dark tights, heavy eyeshadow, one eyebrow raised in permanent offence. Main colour mustard yellow.'),
  'modelos/detetive/referencia': guest('A paranoid woman detective who suspects even the furniture: an oversized blue deerstalker cap, a short blue belted trench coat ending at mid thigh, a round magnifying glass worn as a big monocle over one eye that makes that eye look gigantic, blue trousers, brown shoes, squinting suspiciously. Main colour royal blue.'),
  'modelos/chef/referencia': guest('A gluttonous man chef: an absurdly tall wobbly white chef hat, a big round belly, an orange chef jacket with a double row of buttons, an orange neckerchief, chequered trousers, a tiny curled moustache, nostrils flared as if sniffing everything. Main colour orange.'),
  'modelos/magico/referencia': guest('A failed man magician: a tall teal top hat with two white rabbit ears sticking out of it, a tight teal tailcoat with short tails, a crooked bow tie, playing cards falling out of his sleeves, a singed thin moustache, a nervous forced smile. Main colour teal.'),
  'modelos/fortao/referencia': guest('A huge muscular strongman who is afraid of the dark, a man: immense shoulders and thick arms, tiny skinny legs, tight green striped pyjamas with short sleeves and shorts, a green nightcap with a pompom, fluffy bunny slippers, worried eyebrows and a trembling lip. Main colour leaf green.'),
  'modelos/relogio/referencia': furniture('The tall grandfather clock of this image, reddish brown wood with mustard gold trim, about 2.7 times taller than wide. The upper part has one big perfectly round flat dial in plain bone white, completely blank: no clock hands, no numbers, no marks, no centre dot, just an empty disc inside a gold ring. The lower part has one tall rectangular opening, deep, dark and completely empty: no pendulum, no weights, no chains, no glass, no door. A wide base and a small pediment on top with three chunky gold finials.'),
  'modelos/armario/referencia': furniture('The old wooden wardrobe of this image, reddish brown wood, about twice as tall as wide, with a small pointed pediment and chunky short feet. Two tall doors, both closed, with a thin dark gap between them. Each door has five thick horizontal dark slits in its upper half, as if for spying from inside, a plain panel in its lower half, and one big round mustard gold knob near the middle. Nobody inside.'),
  'modelos/cofre/referencia': furniture('An old heavy iron safe box, dark grey purple metal, a bit taller than wide, on four chunky short feet. One single thick door, closed, covering almost the whole front as a clearly separate raised slab with a dark groove all around it. Two fat gold hinges on the left edge of the door. In the middle of the door, one big round mustard gold combination dial with plain notches and, below it, one gold handle. Big round rivets on the frame.'),
  'modelos/alavanca/referencia': furniture('A wall mounted mad scientist lever switch. A thick dark grey purple iron wall plate, a bit taller than wide, with four big rivets and one vertical dark slot in the middle. From a chunky round pivot in the centre of the plate comes one single thick mustard gold metal arm, pointing exactly straight up, standing clearly in front of the plate without touching it, ending above the top edge of the plate in one big round wine red ball handle. No cables.'),
  'modelos/relogio/lado': sideOf('relogio', 'The front of the clock points to the left edge of the image. The body is a solid box about half as deep as it is wide, with plain wooden side panels. The dial ring sticks out just a little on the left. The back, on the right, is perfectly flat.'),
  'modelos/armario/lado': sideOf('armario', 'The front of the wardrobe, with the doors and the round knobs sticking out a little, points to the left edge of the image. The body is a deep solid box, almost as deep as it is wide, with one plain wooden side panel. The back, on the right, is perfectly flat.'),
  'modelos/cofre/lado': sideOf('cofre', 'The front of the safe, with the thick door slab, the gold dial and the gold handle sticking out in profile, points to the right edge of the image, and the two gold hinges are on the side nearest to us, next to the door. The body is a heavy solid box almost as deep as it is wide, with a plain iron side. The back, on the left, is perfectly flat.'),
  'modelos/alavanca/lado': sideOf('alavanca', 'The front points to the left edge of the image. The wall plate is a thick slab seen edge-on, with a perfectly flat vertical back on the right. The round gold pivot sticks out of the plate to the left, and the straight gold arm rises exactly vertically from it, parallel to the plate, with a clear empty gap between the arm and the plate, ending in the wine red ball.'),
  'modelos/livro/referencia': prop('One thick old closed book standing upright on its bottom edge, its front cover facing us, about three quarters as wide as it is tall. The spine is on the left edge, in exactly the same almost white leather as the cover, not brown. The cover is one plain smooth sheet of almost white, bone coloured leather, thick as a board, slightly warped and dented, completely empty: no title, no emblem, no pattern, no border, no lines. Two big chunky mustard gold metal corner guards, on the top right and bottom right corners. No bookmark, no strap, no clasp.'),
  'modelos/livro/lado': sideOf('livro', 'This is the side opposite to the spine. From left to right: the thick bone coloured front cover board seen edge-on with its gold corner guards at the top and at the bottom, then the wide block of old paper pages in darker aged mustard beige with a few long vertical page lines, set clearly deeper than the covers, then the thick bone coloured back cover board. The whole book is a tall narrow upright rectangle, about 3.6 times taller than it is thick.'),
  'modelos/livro/lombada': sideOf('livro', 'This is the spine side: one single plain smooth bone coloured leather spine that covers the whole thickness of the book, slightly rounded, with three chunky raised horizontal bands of the same bone coloured leather. No pages visible, no gold. The whole book is a tall narrow upright rectangle, about 3.6 times taller than it is thick.'),
  'modelos/vela/referencia': prop('One short fat candle in the crooked brass candle holder of this image. The mustard gold brass holder has a wide round chunky base, a short bent stem and a round drip dish. The candle is very thick, bone white, leaning a little, half melted, with four or five fat wax drips running down its sides and over the edge of the dish. On top, one short thick black burnt wick. The candle is NOT lit: no flame, no fire, no smoke, no glow. The candle is a bit taller than the holder, and the whole object is about twice as tall as it is wide.'),
  'modelos/carta/referencia': prop('One old crumpled paper envelope, closed, seen flat from the front like a picture hanging on a wall, wider than tall (about 1.4 times). Aged bone coloured paper with bent corners, a few big folds and one torn edge. The big triangular flap points down to the centre, and is held by one very large thick round wax seal, dark wine red, with an irregular melted border and a plain smooth pressed centre, without any symbol. No stamp, no address, no ribbon, no string.'),
  'modelos/carta/lado': sideOf('carta', 'The envelope is thin: a narrow vertical sliver of bone coloured paper, about eight times taller than it is thick, slightly wavy, with a flat back on the right. The thick dark wine red wax seal sticks out to the left at the middle of the height, like a small half dome.'),
  'modelos/arca/referencia': prop('One big old wooden treasure chest, closed, reddish brown wood, more than twice as wide as tall (about 2.2 times). The lower body is a wide solid wooden box, a bit taller than the lid. The lid is a low arched barrel top that overhangs the body a little, sitting slightly crooked, with one thin dark horizontal gap between the lid and the body all along. Two thick mustard gold metal straps with big rivets, one close to the left end and one close to the right end, run over the lid and down the body. Between the two straps, the front of the body is one single wide, plain, flat, smooth and completely empty wooden panel. No lock, no keyhole, no clasp, no handle on the front, nothing in the middle. Four chunky short feet.'),
  'modelos/arca/lado': sideOf('arca', 'The front of the chest points to the left edge of the image. The body is a deep solid wooden box, a bit deeper than the whole chest is tall (about 1.25 times), with one plain wooden end panel, one mustard gold corner edging at each side and one chunky dark iron ring handle in the middle. The lid is a low half-barrel arch over the whole depth, highest in the middle, with a mustard gold rim, and one thin dark horizontal gap separates it from the body. The back, on the right, is flat.'),
  'modelos/disjuntor/referencia': prop('One antique wall mounted electrical fuse box without its door, dark grey purple iron, almost square, just a bit taller than wide. A chunky riveted iron frame, about one tenth of the width, goes all around one single big rectangular recess. The inside of the recess is one flat, smooth, very dark and completely empty back panel: no switches, no levers, no fuses, no lamp, no wires, no screws. On the left edge of the frame, two fat broken mustard gold hinges, left over from the lost door. In the middle of the top part of the frame, one small mustard gold metal plate shaped like a lightning bolt. No cables, no pipes.'),
  'modelos/disjuntor/lado': sideOf('disjuntor', 'The front of the box points to the left edge of the image. The box is a shallow solid slab of dark grey purple iron, about five times taller than it is deep, with big rivets along its plain side. The frame sticks out just a little on the left. The back, on the right, is one perfectly flat vertical line.'),
  'modelos/sofa/referencia': furniture('One small old two seat sofa in wine red fabric, much wider than tall (about 2.35 times). Two fat rounded armrests, a low thick back with an almost flat top edge, and two seat cushions deeply sunken towards the middle, as if somebody very heavy had just got up. One or two mustard patches sewn on. Short chunky wooden feet, but the foot at the front right corner is broken off, and that corner rests on a small crooked pile of three thick old books. Nobody on it, no pillows, no blanket.'),
  'modelos/sofa/lado': sideOf('sofa', 'The front of the sofa points to the left edge of the image. We see one fat rounded armrest from the outside, in wine red fabric, and behind it, on the right, the thick back, which is only a little taller than the armrest and has a flat vertical rear. The sofa is about as deep as it is tall. At the bottom left, the small pile of three old books takes the place of the front foot; at the bottom right, one short wooden foot.'),
  'modelos/lareira/referencia': furniture('One big old stone fireplace without chimney, made of few big dark grey purple stone blocks, a bit taller than wide (about 1.25 times). On top, one very thick flat reddish brown wooden mantel shelf, the widest part of all, perfectly straight and completely empty. In the middle, one huge deep opening down to the floor, very dark and completely empty, about 62 percent of the total width and 70 percent of the total height. The opening has a saggy rounded top, like a big yawning mouth, and two big crooked paler stones hang from its upper edge like two buck teeth. A thick stone pillar on each side. No fire, no logs, no embers, no ashes, no grate, no candles.'),
  'modelos/lareira/lado': sideOf('lareira', 'The front of the fireplace points to the left edge of the image. We see one tall narrow plain side wall of few big dark grey purple stone blocks, about 3.4 times taller than it is deep, and on top the end of the very thick wooden mantel shelf, which sticks out a little to the left. The back, on the right, is one perfectly flat vertical line.'),
  'modelos/cama/referencia': furniture('One old double bed, seen exactly from its foot end, a bit wider than tall (about 1.25 times). At the back, a tall crooked wooden headboard with a wavy top between two thick posts, each one ending in a mustard gold ball. At the front, a low wooden footboard, less than half as high as the headboard, between two short posts, also with gold balls. Just above the footboard we see the thick mattress covered by a patchwork quilt in wine red, plum and a few mustard squares, hanging a little over both sides, and at the back two squashed bone white pillows leaning on the headboard. Under the bed, an open empty gap. Nobody in it.'),
  'modelos/cama/lado': sideOf('cama', 'The foot of the bed points to the left edge of the image and the head is on the right. From left to right: the low footboard seen edge-on with its gold ball, the long thick horizontal mattress with the wine red patchwork quilt hanging over the side rail, one squashed white pillow, and the tall headboard seen edge-on with its gold ball at the top right. The bed is about 1.3 times longer than its headboard is tall. Under the side rail, a long open empty gap down to the floor.'),
  'modelos/banheira/referencia': furniture('One old freestanding bathtub, its long side facing us, in dirty bone white enamel with a thick rolled rim, much wider than tall (the tub alone about 3.4 times). It stands on four short fat mustard gold chicken feet with three thick toes each, every foot turned to a different direction. A few big dark chips in the enamel. At the right end, one crooked chunky mustard gold tap rises above the rim and bends over the tub. The tub is empty: no water, no foam, no duck, no shower, no curtain.'),
  'modelos/banheira/lado': sideOf('banheira', 'We look at the short end of the tub, the end with the tap. The tub is a rounded bowl shape in dirty bone white enamel, wider at the thick rolled rim than at the bottom, almost twice as wide as it is tall. The crooked mustard gold tap stands in the middle and rises above the rim. Below, two fat gold chicken feet, turned to different directions.'),
  'modelos/cadeira/referencia': furniture('One very simple dining chair in light brown wood, much taller than wide (about 2.4 times). A tall narrow crooked back, leaning a little to one side, made of two posts and three thick horizontal boards. Four straight chunky square legs. One flat squashed wine red seat cushion, at a bit less than half of the total height. Made of extremely few big simple blocks.'),
  'modelos/cadeira/lado': sideOf('cadeira', 'The front of the chair points to the left edge of the image. From the side: the tall back post on the right, going from the floor to the top, one shorter front leg on the left, and the flat seat with the squashed wine red cushion between them. The seat is about as deep as the chair is wide in the front view.'),
  'modelos/piano/referencia': furniture('One old upright piano in very dark aubergine purple wood, almost black, almost twice as wide as tall (about 1.8 times). At mid height a thick keyboard shelf sticks out towards us, with about sixteen very big chunky keys in one single row that look like a set of bad false teeth: yellowish bone white, crooked, of uneven heights, and three of them are missing, leaving dark gaps. No black keys. Two thick short front legs under the shelf, two small mustard gold pedals near the floor, and one plain front panel above the keys with a simple raised frame. The top is one flat, straight, empty board. No sheet music, no candles, no stool.'),
  'modelos/piano/lado': sideOf('piano', 'The front of the piano points to the left edge of the image. The tall main body is a plain flat dark aubergine box on the right, about half of the total depth, with a flat vertical back. The thick keyboard shelf sticks out to the left at mid height, with the bone white keys barely visible on top, and one thick front leg goes from the shelf down to the floor. The whole piano is a little deeper than it is tall.'),
  'modelos/armadura/referencia': prop('One empty medieval suit of armour standing on a low square dark wooden pedestal, about 2.2 times taller than wide. Dull grey purple steel. A huge round potbellied breastplate, wide shoulder plates, very thin shins and big pointed iron shoes. The helmet is far too big and tilted to one side, with one dark horizontal slit, and a limp withered wine red plume droops from its top. The iron gauntlet on the left side of the image holds a very long straight wooden pole standing upright on the pedestal, like a lance, but its upper end is a big fluffy mustard yellow feather duster, as high as the helmet. The other arm hangs down, resting on the belly. Nobody inside, no eyes.'),
  'modelos/armadura/lado': sideOf('armadura', 'The front of the armour points to the left edge of the image. The huge round belly of the breastplate sticks out to the left, the back is flatter, the shins are very thin, the pointed iron shoes point to the left, and the big helmet shows its dark slit only at its left edge, with the wine red plume drooping to the right, behind it. The low square pedestal is as deep as it is wide. The wooden pole of the feather duster stands upright a little in front of the body.'),
  'modelos/fogao/referencia': furniture('One old wood burning kitchen stove in dark grey purple cast iron, wider than tall (the stove alone about 1.7 times), on four chunky short feet, with a thick flat top plate that sticks out a little on every side. Two big square oven doors side by side, each one with a mustard gold handle and one single wide horizontal slit where bright orange embers glow. On the top plate, on the left half, stands one big fat round black iron cauldron with a closed lid and one small gold knob. The right half of the top plate is completely empty. No pipe, no chimney, no flames, no smoke, no other pots.'),
  'modelos/fogao/lado': sideOf('fogao', 'The front of the stove points to the left edge of the image. The body is a plain solid box of dark grey purple iron, about three quarters as deep as it is tall, with the thick top plate sticking out a little, two chunky short feet, and the two gold door handles sticking out at the left. On the top plate, in the middle of the depth, stands the fat round black cauldron with its closed lid and gold knob. The back, on the right, is flat.'),
  'modelos/poltrona/referencia': furniture('One old armchair in bottle green fabric, a bit taller than wide (about 1.1 times). A tall, crooked back that leans to one side, two fat armrests, one thick sagging seat cushion and four short chunky wooden feet. Bone white stuffing bulges out of one big rip in the back, and one big chunky grey metal coil spring, with only three thick coils, pops out of the seat cushion. Nobody on it.'),
  'modelos/poltrona/lado': sideOf('poltrona', 'The front of the armchair points to the left edge of the image. We see one fat armrest from the outside, in bottle green fabric, and on the right the tall thick back, leaning a little backwards. The chunky metal coil spring pops up just above the armrest. The armchair is a bit less deep than it is tall. Two short chunky wooden feet.'),
  'modelos/penteadeira/referencia': furniture('One old dressing table with a mirror, reddish brown wood, a bit taller than wide in total (about 1.1 times). The table is less than half of the total height: one wide thick flat top, completely empty, four thin crooked bent legs, and under the top one small drawer, stuck half open and askew, with a mustard gold knob. Behind the top stands one big upright oval mirror in a thick mustard gold frame. The face of the mirror is one flat, plain, smooth, light lilac surface: no reflection, no shine, no cracks. Nothing on the table.'),
  'modelos/penteadeira/lado': sideOf('penteadeira', 'The front of the table points to the left edge of the image. The table is a bit less deep than it is tall: one thick flat top seen edge-on, two thin crooked legs, and the small drawer sticking out a little at the left, under the top. At the right end, at the very back of the top, stands the mirror seen exactly edge-on: one thin upright mustard gold frame, much taller than the table.'),
  // O hotel na neve
  'modelos/balcao/referencia': lodge('One long old hotel reception desk, seen from the guests\' side, very wide and low, exactly 4 times wider than tall. Reddish brown wood. On top, one very thick, perfectly flat, perfectly straight and completely empty counter board, the widest part of all, with a thin mustard gold brass edge. Under it, a solid front with five big raised wooden panels side by side between thick wooden posts. One of the panels hangs crooked from a single nail. A thick mustard gold brass foot rail runs along the whole front near the floor, on four chunky brass brackets, and it is bent down in the middle, as if somebody very heavy had stood on it. A dark plinth at the bottom. Nothing on the desk: no bell, no lamp, no papers, no plant.'),
  'modelos/lareira-hotel/referencia': lodge('One big old stone fireplace together with its chimney and a moose head, one single object, about 1.5 times taller than wide. The lower half: two thick pillars of few big rough grey purple stone blocks, a thick stone beam across the top, and between them one huge deep square opening down to the floor, very dark and completely empty, about 58 percent of the total width. Exactly at half of the total height, one very thick, perfectly straight and completely empty reddish brown wooden mantel shelf, the widest part of all. The upper half: one straight chimney breast of the same big stone blocks, about 70 percent of the total width, ending flat at the top. In the middle of the chimney, the big chunky head of a living moose comes straight out of the stones towards us, as if the rest of it was stuck on the other side of the wall: brown fur, a big paler muzzle with two nostrils, two big round googly eyes looking sideways in embarrassment, two short wide chunky bone coloured antlers with three fat points each, not wider than the chimney, and a wine red woolly winter hat with a bone white pompom between them. No fire, no logs, no embers, no socks, no candles, no hearth slab.', { size: '1024x1536' }),
  'modelos/carrinho/referencia': lodge('One hotel luggage trolley, loaded, about as wide as tall. One low flat platform with a wine red carpet and a thick mustard gold brass edge, on chunky black wheels. One single thick mustard gold brass tube rises from the left end of the platform, bends into one big round arch over the top, and comes down at the right end. On the platform, on the left, one big olive green suitcase with a smaller mustard brown one lying crooked on top. On the right, one wine red suitcase standing upright. They are old thick leather boxes with mustard gold corners and one dark strap each. On top of the wine red suitcase stands a small palm tree in a terracotta pot, with six fat green leaves, all of it below the arch, and it wears a thick blue knitted winter scarf around its trunk, as if it was freezing.', { size: '1024x1024' }),
  'modelos/casacos/referencia': lodge('One long wooden coat rack full of winter coats, about 1.45 times wider than tall. Two thick reddish brown wooden posts, one at each end, go from the floor to one thick, flat, empty hat shelf, which is the very top of the object, with nothing above it. Under the shelf, one thick wooden board with six mustard gold hooks. From the hooks hang six thick puffy winter coats, side by side, almost touching, each one in one single plain colour, from left to right: wine red, blue, mustard yellow, leaf green, lilac purple, orange. Different lengths, sleeves hanging down, fat simple bone white fur collars, no buttons. The green coat has a wider dark opening in its fur collar, and out of it peek two huge perfectly round white googly eyes, side by side, as big as fists, looking sideways: somebody is hiding inside, and nothing else of them is visible. The coats hang almost down to the boots. At the bottom, one low wooden board between the posts, and on it only two pairs of big chunky snow boots, one dark purple pair at the left and one brown pair at the right, one of the brown boots lying on its side.'),
  'modelos/esquis/referencia': lodge('One wide wooden ski rack, about 1.3 times wider than tall. Two thick reddish brown wooden posts with chunky feet, one at each end, joined by two thick horizontal wooden beams, one at a quarter and one at two thirds of the height. In front of the beams stand five pairs of thick, wide, chunky old skis, upright, side by side, with clear gaps between the pairs, with rounded curved tips at the top, higher than the posts. Each pair has one single plain colour, from left to right: wine red, blue, mustard yellow, leaf green, pink. In the mustard yellow pair, in the middle, one ski is snapped in two: only its lower half still stands, ending in big jagged pale wooden splinters, and its upper half hangs crooked, tied to the other ski with a big white bandage. Each ski has one chunky dark binding at a third of its height. Nothing else.'),
  'modelos/freezer/referencia': lodge('One old chest freezer, the long low kind that opens from the top, exactly 2 times wider than tall. Dirty bone white enamel, a big box with chunky bevelled corners, on a low dark plinth. The very thick flat white lid does not close well: a thick crust of pale blue ice and fat short icicles come out of the gap under the lid, all along the front edge, bigger on the right. One chunky dark metal handle in the middle of the front edge of the lid. The left half of the front, under the ice, is one perfectly flat, smooth, clean and empty panel. On the right half, one empty limp lilac purple knitted sweater sleeve hangs out from under the lid, down the front, with a thick cuff and no hand. The top of the lid is flat and completely empty.', { size: '1536x1024', ground: 'dark blue grey' }),
  'modelos/cama-hotel/referencia': lodge('One cheap old hotel double bed, seen exactly from its foot end, about 1.45 times wider than tall. At the back, one simple low headboard: one thick, slightly crooked reddish brown wooden board with one wine red padded panel in the middle. In front of it, one thick, perfectly flat bone white mattress on a thick simple reddish brown wooden frame. No footboard. Two flat squashed bone white pillows lie side by side against the headboard. One thick folded bottle green blanket lies across the foot end of the mattress. Under the frame, an open empty gap, about a quarter of the total height, with one short thick square wooden leg at the left corner; the leg at the right corner is missing, and one old dark purple snow boot stands there in its place. Nobody in the bed. Made of extremely few big simple blocks.'),
  'modelos/comoda/referencia': lodge('One old hotel chest of drawers, wide and low, about 1.6 times wider than tall, in reddish brown wood. One thick, perfectly flat and completely empty top board. Six drawers in two columns and three rows, with thin dark gaps between them, each with one single round mustard gold knob. The middle drawer of the right column is stuck half open and crooked, and one mustard yellow sock hangs out of it. Four very short chunky feet. No mirror. Made of extremely few big simple blocks.'),
  'modelos/malas/referencia': lodge('One tall crooked tower of six old leather suitcases of different sizes, one single heap, almost square, only 1.2 times wider than tall, leaning as if it was about to fall. Four layers: two big ones side by side at the bottom, two in the second layer, one in the third layer and one on top, turned at slightly different angles. Colours: wine red, olive green, mustard brown, dull blue, dark brown, plum purple. Every suitcase is one thick chunky box with mustard gold corners, one dark strap and one chunky dark handle, and some have one plain round coloured sticker. The right suitcase of the second layer is open just a little, and out of its dark gap comes one big cartoon hand with four fat beige fingers, resting on the edge, as if somebody had been packed inside by mistake. Only the hand is visible.', { size: '1024x1024' }),
  'modelos/cesto/referencia': lodge('One big round wicker laundry basket overflowing with dirty laundry, about 1.5 times wider than tall. The basket is golden brown wicker, a wide chunky tub, a little wider at the top, with a thick braided rim, two darker horizontal bands and a simple big weave pattern. A round heap of crumpled clothes rises over the rim: wine red, bone white, blue, mustard yellow, pink, green. Right in the middle of the front, one pair of huge bone white boxer shorts with five big red hearts hangs over the rim, spread open and completely visible, down to the middle of the basket. At the left, one long blue sock hangs over the rim. Nobody inside.'),
  'modelos/lavadora/referencia': lodge('One old front loading washing machine, stout, only 1.15 times taller than wide. One dirty bone white enamel box, a little dented, with chunky bevelled edges, on a low dark plinth. Across the top of the front, one dull blue control strip with one round mustard gold knob at the left and one small dark round light at the right. Below it, exactly in the middle of the width and a little below half of the height, one perfectly round porthole door with a thick grey metal ring and dark navy blue glass, a bit more than half as wide as the machine, with wide empty enamel on both sides of it. The top is flat and completely empty. No foam, no clothes, no hose. Made of extremely few big simple shapes, almost just a box.', { size: '1024x1024', ground: 'dark blue grey' }),
  'modelos/prateleira/referencia': lodge('One big wide old lost and found shelving unit, exactly 1.8 times wider than tall, a solid box of thick reddish brown boards with a closed back board and thick closed side panels. At the very top, across the whole width, one thick, plain, smooth, straight wooden header board, about one ninth of the whole height, completely empty and flat, and nothing above it. Under it, exactly four big open compartments, two above and two below, separated by one thick vertical board in the middle and one thick horizontal shelf. They are crammed with few very big, chunky, simple lost things, each one in plain colours, none of them sticking out of the shelves. Top left compartment: one huge mustard yellow rubber duck with an orange beak and a silly stare, and next to it one giant set of false teeth, pink gums and big square white teeth, grinning, on a brown cardboard box. Top right compartment: one big pineapple with green leaves wearing a blue round ski helmet that is too big for it, and one brown cardboard box. Bottom left compartment: one pair of big wine red snow boots and two stacked brown cardboard boxes, badly closed. Bottom right compartment: one big mustard gold bucket with three closed umbrellas leaning in it, one red, one blue, one green, with thick curved handles, and one brown cardboard box.'),
  'modelos/varal/referencia': lodge('One free-standing old clothesline full of laundry, about 1.5 times wider than tall. Two thick, plain, square reddish brown wooden posts, one at each end, each one standing on one low chunky wooden foot. The posts end flat, cut straight, and one thick bone white rope is tied around the very top of both posts, so the rope is the highest part of the object, with no knobs, no spikes and nothing above it. Three things hang from the rope and fill all the space between the posts, almost touching each other, each one held by two short wooden clothespins that do not go above the rope. At the left, one very wide plain white bed sheet, as wide as one third of the whole object. In the middle, narrower, one pair of old wine red long johns seen from behind, with two long legs and, on the bottom, one big square flap closed by two big round bone white buttons, with one corner of the flap hanging open. At the right, one very wide plain light blue bed sheet, also as wide as one third of the whole object, straight, perfectly flat and smooth like a board. Both sheets start right under the rope and go almost down to the floor, and end at one sixth of the height, all at the same level. The cloth is as thick as a quilt, with only two or three broad simple folds in the white sheet.', { ground: 'dark blue grey' }),
  'modelos/banco/referencia': lodge('One long low wooden bench from a ski changing room, exactly 4 times wider than tall, in reddish brown wood. The seat is made of three thick long wooden slats that go from end to end, perfectly straight, flat and level, so from the front we see the long edge of the first slat. Two chunky simple wooden leg frames, one near each end, joined by one thick low beam between them. On the seat, at the far left end, one single lost winter glove, thick and puffy, plain blue with a fat bone white cuff, standing upright on its cuff with its five fat fingers spread, as if waving hello. All the rest of the seat, from the glove to the right end, is completely empty. Made of extremely few big simple blocks.'),
  'modelos/balcao/lado': sideOf('balcao', 'The front of the desk points to the left edge of the image. We see only the short end of the desk: one plain solid reddish brown wooden end panel, about 1.6 times taller than wide, with the very thick flat counter board on top, sticking out a little at both sides, and the thick round end of the brass foot rail sticking out at the left, near the floor. The back, on the right, is flat.', { size: '1536x1024' }),
  'modelos/lareira-hotel/lado': sideOf('lareira-hotel', 'The front of the fireplace points to the left edge of the image. From the side it is a very tall and narrow object. Below, one plain stone pillar of few big blocks, about a third as wide as it is tall. At half of the height, the end of the thick wooden mantel shelf, which sticks out a little to the left. Above, the side of the stone chimney, a little narrower than the pillar. The moose head sticks out from the chimney to the left, in profile: thick neck, long muzzle pointing to the left, one googly eye, one antler, and the wine red woolly hat with its pompom. The back, on the right, is one perfectly flat vertical line from the floor to the top.'),
  'modelos/carrinho/lado': sideOf('carrinho', 'We look at the short right end of the trolley, and the front points to the left edge of the image. The whole object is about 1.9 times taller than wide. The low platform with its brass edge is seen from its short end, with two chunky black wheels. The brass tube is one single straight vertical post in the middle of the platform, from the platform to the top of the arch. Behind the post, the wine red suitcase standing on the platform, and on top of it the terracotta pot with the palm tree and its blue scarf.', { size: '1024x1024' }),
  'modelos/casacos/lado': sideOf('casacos', 'The front of the coat rack points to the left edge of the image. We see only the short right end: one single thick wooden post, from the floor to the top, on the right, with a flat back, the end of the hat shelf on top, sticking out to the left, the puffy orange coat hanging in front of the post, seen from its side with one sleeve and its fur collar, and at the bottom one chunky snow boot pointing to the left on the low board. The whole object is about 3 times taller than wide.', { size: '1536x1024' }),
  'modelos/esquis/lado': sideOf('esquis', 'The front of the ski rack points to the left edge of the image. We see only the narrow right end: one thick wooden post on the right with one long chunky foot under it, and in front of it, at the left, one pink ski standing upright, seen edge-on as a thin tall slab, with its curved tip at the top bending to the left and one chunky dark binding. The whole object is about 4.4 times taller than wide.', { size: '1536x1024' }),
  'modelos/freezer/lado': sideOf('freezer', 'The front of the freezer points to the left edge of the image. We see only the short end: one plain dirty bone white enamel box, a little taller than wide, with the thick flat lid on top, a bit of pale blue ice under the lid at the left, the lilac purple sleeve hanging in profile at the left edge, and the low dark plinth. The back, on the right, is flat.', { size: '1536x1024', ground: 'dark blue grey' }),
  'modelos/cama-hotel/lado': sideOf('cama-hotel', 'The foot of the bed points to the left edge of the image and the head is on the right. From left to right: the long thick horizontal wooden frame with the thick flat bone white mattress on top, the folded bottle green blanket lying across the mattress at the far left, one flat pillow at the right, and the headboard seen edge-on as one thick vertical wooden board at the right end, 1.8 times higher than the mattress. The whole bed is about 2 times longer than tall. Under the frame, a long open empty gap, with the old dark purple snow boot standing at the left end and one short square wooden leg at the right end.', { size: '1536x1024' }),
  'modelos/comoda/lado': sideOf('comoda', 'The front of the chest of drawers points to the left edge of the image. We see one plain reddish brown wooden side panel, taller than wide (about 1.45 times), with the thick flat top board sticking out a little, the gold knobs sticking out at the left, and the half open middle drawer sticking out further to the left, with the sock hanging from it. The back, on the right, is flat.', { size: '1536x1024' }),
  'modelos/malas/lado': sideOf('malas', 'The front of the pile points to the left edge of the image. The same crooked pile of suitcases seen from its right side: the short ends of the thick boxes, one big one at the bottom and three more stacked over it, with their mustard gold corners and dark straps, and the beige cartoon hand hanging out at the left side in the middle of the height. The pile is about as wide as tall.', { size: '1024x1024' }),
  'modelos/cesto/lado': sideOf('cesto', 'The front of the basket points to the left edge of the image. The same round wicker basket seen from its right side, about 1.35 times wider than tall, with the same thick rim, the same two darker bands and the same round heap of coloured clothes, and the bone white boxer shorts with red hearts hanging over the rim at the left edge, seen in profile.', { size: '1536x1024' }),
  'modelos/lavadora/lado': sideOf('lavadora', 'The front of the washing machine points to the left edge of the image. We see one plain flat dirty bone white side panel, about 1.3 times taller than wide, with the low dark plinth, and at the left the thin profile of the round porthole ring and of the gold knob, sticking out just a little. The back, on the right, is flat.', { size: '1024x1024', ground: 'dark blue grey' }),
  'modelos/prateleira/lado': sideOf('prateleira', 'The front of the shelving unit points to the left edge of the image. We see only one plain flat solid reddish brown wooden side panel, very tall and narrow, about 3.4 times taller than wide, from the floor to the top, with a perfectly flat vertical back on the right and the end of the thick header board at the top. No compartments and no lost things are visible from this side.', { size: '1536x1024' }),
  'modelos/varal/lado': sideOf('varal', 'We look at the narrow end of the clothesline, so it is a very tall and very thin object, about 5 times taller than wide. One thick wooden post, exactly in the middle, goes from the floor to the top, standing on one low chunky wooden foot that sticks out the same to the left and to the right, about 4 times wider than the post. Behind the post, only the thin edge of the hanging sheet peeks out a little on both sides. No long johns visible.', { size: '1536x1024', ground: 'dark blue grey' }),
  'modelos/banco/lado': sideOf('banco', 'We look at the short left end of the bench, a bit wider than tall. At the top, the ends of the three thick wooden slats, side by side, all at the same height, separated by two clearly visible gaps through which the background can be seen. Under them, one chunky wooden leg frame, with one leg at the left, one leg at the right and one cross beam. On top, the blue glove standing on its cuff, seen from its side, thin, exactly in the middle.', { size: '1536x1024' }),
  // As que a mansão e o hotel dividem
  'modelos/caldeira/referencia': lodge('One big fat old basement steam boiler that looks like a very sleepy face, a bit taller than wide (1.2 times). One stout upright round iron barrel, dark grey purple iron, with two thick rusty brown bands around it, one at the very bottom and one right under the top, a low rounded iron dome on top, and one low chunky iron base. High up on the front, side by side, two big round bone white dials with thick mustard gold rims are the eyes: each one has one single small black round spot in the middle, and one thick heavy rusty iron eyelid that droops down over its upper half, so the boiler is almost asleep. In the lower third of the front, one wide low firebox opening with rounded corners and a thick rusty frame is the yawning mouth, with only three thick short iron bars as teeth and glowing orange embers inside. Between the eyes and the mouth there is one big, completely empty, smooth, perfectly flat iron plate, as wide as one third of the object, with nothing on it. On each side, a little below the middle of the height, one thick rusty brown pipe comes out of the barrel, bends upwards in a square elbow and ends right after the bend, cut flat and open. Nothing else on the sides, no other pipes, no wheels, no needles, no chimney.', { size: '1024x1024' }),
  'modelos/cristaleira/referencia': lodge('One very wide old china cabinet, 1.4 times wider than tall, in thick reddish brown wood. The lower third is a closed cupboard with four simple square doors in a row, each one with one round mustard gold knob. Above it, one single very wide open compartment with a closed dark back board, without glass and without doors, divided in two rows by only one long shelf. On top, one simple thick flat cornice. The long shelf has snapped exactly in the middle and sags in a wide V, and it is held up there by one tall, crooked, wobbling pile of bone white plates standing on the row below, right in the middle. The rest of the crockery is very big, simple and chunky, bone white with a few plain blue, wine red and mustard gold pieces, only four things on each side of the middle: on the shelf, one fat teapot and one crooked stack of three bowls at the left, and one leaning tower of four teacups and one round soup tureen at the right; on the row below, one big jug and one big round plate standing upright against the back at the left, and one big round blue plate standing upright against the back and one crooked stack of bowls at the right. Nothing sticks out of the cabinet.'),
  'modelos/mesa/referencia': lodge('One old rectangular wooden table, exactly 2.25 times wider than tall, in reddish brown wood. One thick, perfectly straight, flat, level and completely empty rectangular table top with square corners. Right under it, one very low simple straight wooden apron, only a bit taller than the top is thick. Four thick chunky square wooden legs, one at each corner, clumsily carved and crooked, each one bending in a different direction like a tired knee. The front right leg is too short and stands on one chunky grey brick. Pure flat front elevation, like a technical drawing: the top of the table is seen exactly edge-on, as one straight horizontal bar, and the two back legs are exactly hidden behind the two front legs, so only two legs are visible, one at the far left end and one at the far right end, with one wide empty space between them. No drawers, no stretchers between the legs, nothing round. Made of extremely few big simple blocks.'),
  'modelos/bancada/referencia': lodge('One long kitchen island counter, exactly 2.9 times wider than tall. On top, one very thick, perfectly straight, flat, level and completely empty slab of plain light grey purple stone, with square corners, sticking out a little on all sides. Under it, one plain solid box of reddish brown wood on a low dark plinth, with six big simple drawers on the front, in three columns and two rows, with thin dark gaps between them, each one with one single round mustard gold knob. The upper drawer in the right column is badly closed and a little crooked, and out of it hangs one short string of three fat brownish red sausages. Nothing round except the knobs and the sausages. Made of extremely few big simple blocks.'),
  'modelos/barris/referencia': lodge('Three old wooden barrels standing close together, as one single group, about 1.3 times wider than tall. In the middle, in front, one very big fat barrel, bulging in the middle, made of wide chunky vertical reddish brown wooden staves, each stave cut at a slightly different height so its top rim is crooked, open on top, with two thick dark grey purple iron hoops, the lower one slipped down a little and tilted. On its front, one short crooked wooden plank is nailed diagonally over a crack, like a sticking plaster, with two big nails. Behind it, half hidden, one small closed barrel at the left, about two thirds as tall as the big one, and one small closed barrel at the right, a bit taller than the left one, leaning a little towards the big one, each one with two thick iron hoops. Nothing else, no taps, no liquid. Made of few big simple shapes.', { size: '1024x1024' }),
  'modelos/caldeira/lado': sideOf('caldeira', 'The front of the boiler, with the face, points to the left edge of the image. From the side, the barrel is three quarters as wide as it is tall in total, with the rounded dome on top, the two rusty bands and the low base. At the left edge, high up, the thick eyelid and the gold rim of one eye stick out a little, below them the flat iron plate is seen edge-on, and further down the thick frame of the firebox mouth sticks out a little. In the middle of the width, a little below the middle of the height, the thick rusty pipe comes straight towards us and bends upwards, ending cut flat right after the bend. The back, on the right, is plain.', { size: '1024x1024' }),
  'modelos/cristaleira/lado': sideOf('cristaleira', 'The front of the cabinet points to the left edge of the image. We see only one plain flat solid reddish brown wooden side panel, very tall and narrow, about 3.4 times taller than wide, from the floor to the top, with a perfectly flat vertical back on the right, the end of the flat cornice on top and, at the left, low down, one gold knob sticking out a little. No crockery is visible from this side.'),
  'modelos/mesa/lado': sideOf('mesa', 'We look at the short right end of the table, 1.5 times wider than tall. One thick flat table top seen edge-on, the low apron under it, and only two thick crooked legs, one near the left edge and one near the right edge, with a wide empty space between them. The leg at the left is too short and stands on one chunky grey brick.'),
  'modelos/bancada/lado': sideOf('bancada', 'We look at the short right end of the counter, 1.1 times wider than tall. The thick light grey purple stone slab on top, sticking out a little to the left and to the right, and under it one plain flat reddish brown wooden end panel on the low dark plinth, without drawers. At the left edge, two gold knobs stick out a little, one above the other, and the string of sausages hangs next to them. At the right edge, two gold knobs stick out in the same way.'),
  'modelos/barris/lado': sideOf('barris', 'The front of the group points to the left edge of the image. From the side, the very big barrel stands at the left and hides most of the small ones: behind it, at the right, only one small closed barrel sticks out by a bit more than half of its width, about three quarters as tall as the big one. At the left edge of the big barrel the nailed plank sticks out a little, seen edge-on. The group is as wide as it is tall.', { size: '1024x1024' }),
  'modelos/assassino/referencia': { from: 'public/img/capa.jpg', prompt: `Character model reference of the tall masked villain from this image, alone, for 3D modelling and rigging. Full body from hat to boots, seen exactly from the front at eye level, standing upright and symmetrical in a relaxed A-pose: straight arms held 45 degrees away from the body, open empty hands with clearly separated fingers, straight legs slightly apart with a visible gap between them. Very tall and lanky, long thin limbs, oversized boots. Same bone white plague doctor mask with a long beak and big dark round eyes, same bottle green wide brimmed hat, same bottle green raincoat with mustard buttons and upturned collar, but the coat ends at mid thigh and never covers the knees. No lantern, no props. Plain flat light grey background, soft even light, no cast shadow. Stylised low-poly 3D look with flat shaded facets and chunky simple shapes. No text.` },
}

// A tela de entrada: o salão com os seis personagens, deitado e em pé, e o assassino que espia por cima do convite.
// O convite fica por cima do meio da imagem, e é por isso que o meio vem vazio.
const cast = 'Image 1 shows the six characters, and image 2 shows the art style, the mansion and its colours. The six characters must look exactly as in image 1: same clothes, hats, colours, faces and stitched rag-doll skin. All six are there, each one exactly once: the tourist woman in pink with the flamingo swim ring and the huge straw hat, the actress in the mustard turban, the detective woman in blue with the big monocle, the chef in orange with the very tall wobbly hat, the magician in teal with rabbit ears on his top hat, and the strongman in green striped pyjamas with bunny slippers.'
const night = 'The grand hall of the haunted mansion at midnight, seen straight from the front like a theatre stage, rich in detail: dark bottle green damask walls, wine red curtains, crooked golden frames, a grandfather clock at five to midnight, a wide wooden staircase, a moonlit window, candles. Dramatic warm lantern and candle light on the characters, deep aubergine shadows around them.'
const covers = {
  entrada: { size: '2048x1152', from: ['modelos/personagens.jpg', 'web/public/img/capa.jpg'], prompt: `Key art for the title screen of a comedic horror party game, wide shot. ${cast} ${night} The characters are big, about two thirds of the image height, full of life and terribly bad at hiding. LEFT quarter of the image: the enormous strongman trembles with fear and hugs the tourist off the ground like a teddy bear, and in front of them the chef holds a pot lid as a shield and a wooden ladle as a sword, sniffing the air. RIGHT quarter of the image: the detective leans in to examine a perfectly innocent armchair with extreme suspicion, the actress faints theatrically with the back of her hand on her forehead, and the magician hides behind a potted plant that is far too small for him. One banana peel lies on the floor near the left. The CENTRAL HALF of the image, from top to bottom, has no characters and no furniture: only the dark back wall, the empty dim staircase and the wine red carpet, because a big sheet of paper will cover it. Nobody else in the image, no villain, no shadow of a villain. ${look}` },
  'entrada-em-pe': { size: '1152x2048', from: ['modelos/personagens.jpg', 'web/public/img/capa.jpg'], prompt: `Key art for the title screen of a comedic horror party game, tall vertical image. ${cast} ${night} The six characters are crowded together shoulder to shoulder across the BOTTOM THIRD of the image, like a terrified group photo, seen from the waist up or from the knees up, all looking up at something above them: the enormous strongman trembles and hugs the tourist, the chef holds a pot lid as a shield, the detective squints with suspicion, the actress has the back of her hand on her forehead, the magician smiles nervously. The UPPER TWO THIRDS of the image have no characters: only the tall dark back wall, the window with the moon in the top left corner, the top of the grandfather clock in the top right corner, and dim empty space in the centre, because a big sheet of paper will cover it. Nobody else in the image, no villain. ${look}` },
  // As fotos do convite, para escolher o lugar.
  'capa-mansao': { size: '1024x1024', from: ['web/public/img/capa.jpg'], prompt: 'In exactly the art style of this image: a small postcard view of a crooked haunted mansion on a hill at night, seen from outside, big yellow moon, bats, lit windows like two eyes and a front door like a mouth, dark plum sky. One clear simple silhouette, readable at a very small size, fills the whole square, no border. No text, no letters, no watermark.' },
  'capa-hotel': { size: '1024x1024', from: ['web/public/img/capa.jpg'], prompt: 'In exactly the art style of this image: a small postcard view of a crooked old alpine ski hotel buried in snow at night, seen from outside, steep snowy roofs, lit mustard windows like two eyes and a front door like a mouth, a stuck cable car above, dark blue sky with big snowflakes, huge footprints in the snow. One clear simple silhouette, readable at a very small size, fills the whole square, no border. No text, no letters, no watermark.' },
  'capa-cruise': { size: '1024x1024', from: ['web/public/img/capa.jpg'], prompt: 'In exactly the art style of this image: a small postcard view of a crooked old cruise ship tilting on a big wave at night, seen from the side and a bit from the front, two lit mustard portholes like eyes and an anchor hole like a worried mouth on its white bow, one tall leaning wine red funnel with a puff of smoke, an orange lifeboat hanging crooked, big yellow moon, dark teal sea with one huge curling wave, dark plum sky. One clear simple silhouette, readable at a very small size, fills the whole square, no border. No text, no letters, no watermark.' },
  espia: { size: '1536x1024', from: ['web/public/img/capa.jpg'], clear: true, prompt: `Cut-out character sticker on a fully transparent background, in exactly the art style of this image: only the tall masked villain of this image, peeking from behind over the top edge of an invisible sheet of paper, seen exactly from the front. His head is in the centre: the same bottle green wide brimmed hat, the same bone white plague doctor mask with big round dark eyes, looking straight at us with mischievous curiosity, slightly tilted head. The long beak hangs down over the edge of the paper. Left and right of the head, at shoulder width, his two big bone white hands hold the edge from behind: only the long fingers are visible, folded over the edge towards us, all fingertips pointing straight down, both hands at exactly the same height. No arms, no neck, no shoulders, no coat, no body, no paper, no line, no shadow. ${look}` },
}

// Rostos da sala de espera, recortados da referência: lado e canto do quadrado, em pixels da imagem original.
const faces = {
  turista: [640, 190, 60], atriz: [640, 160, 140], detetive: [650, 175, 80],
  chef: [560, 235, 330], magico: [640, 190, 0], fortao: [560, 235, 85],
}

// Desenhos que saem de uma folha só, para terem o mesmo traço. Cada quadro da grade vira um arquivo.
const sheets = {
  // Os símbolos da arca, que também são os ingredientes da sopa. A ordem é a de symbolNames, em mansion_crime_mystery.go.
  simbolos: { columns: 4, names: [0, 1, 2, 3, 4, 5, 6, 7].map((n) => `simbolo-${n}`), prompt: 'A sheet of exactly eight separate icons in a strict grid of 4 columns and 2 rows, every icon perfectly centred in its equal square cell with wide empty margins, nothing touching the cell borders, no grid lines. Top row, left to right: a set of false teeth, a pineapple, a duck, a sock with a hole in it. Bottom row, left to right: a curly moustache, a royal crown, a skull, an open umbrella. Style: rough charcoal and bone white chalk doodles scratched on a flat uniform dark aubergine wall, bold thick lines, funny, instantly readable at small size. No text, no letters, no numbers.' },
  // O pedido do serviço de quarto. As linhas e a ordem são as de `dishes`, em toys.ts.
  pratos: { columns: 5, names: [0, 1, 2, 3].flatMap((row) => [0, 1, 2, 3, 4].map((n) => `prato-${row}${n}`)), prompt: `A sheet of exactly twenty separate funny food icons in a strict grid of 5 columns and 4 rows, every icon perfectly centred in its equal square cell, whole and with wide empty margins, nothing touching the cell borders, no grid lines. First row, left to right: a fried egg wearing glasses; a whole fish on a plate with a shocked face; a plate of spaghetti with neatly combed parted hair; a chicken drumstick wearing a sock; a hamburger with a toothless smile. Second row: a cup of coffee with a tiny cocktail umbrella; a glass of milk with a big moustache; a glass of green juice blowing bubbles; a glass of water with a live goldfish inside; a teacup wearing a knitted scarf. Third row: three green peas lined up in a row; a crying potato; a broccoli with a ribbon bow; a dancing pickle with arms and legs; a carrot sleeping with a nightcap. Fourth row: a wobbling caramel flan; a red jelly with a fly on it; an ice cream melted on the floor, cone up; a banana wearing a necktie; a slice of cake with one big bite missing. Style: chunky low-poly comedic indie video game look, flat shaded, bold simple shapes, on a flat uniform dark aubergine background. No text, no letters, no numbers, no watermark.` },
  // As meias da lavanderia, na ordem de `socks`, em toys.ts.
  meias: { columns: 3, names: [0, 1, 2, 3, 4, 5].map((n) => `meia-${n}`), prompt: 'A sheet of exactly six separate illustrations of one single long sock each, in a strict grid of 3 columns and 2 rows, every sock hanging upright, perfectly centred in its equal square cell, whole sock visible with wide empty margins, nothing touching the cell borders, no grid lines. Top row, left to right: a red sock with big white polka dots; a sock with thick black and yellow horizontal stripes; a plain grey sock with a huge hole and one big pink toe sticking out of it. Bottom row, left to right: a teal sock covered with little pineapples; a plain purple sock with one big orange square patch sewn with clumsy stitches; a green sock covered with many googly cartoon eyes. Style: chunky low-poly comedic indie video game look, flat shaded, very distinct from each other, on a flat uniform dark aubergine background. No text, no letters, no numbers, no watermark.' },
  // Os convidados do jantar. A ordem é a de dinnerQuestions, em mansion_dinner.go.
  convidados: { columns: 3, names: ['general', 'soprano', 'dentista', 'sogra', 'bispo', 'magico'].map((n) => `convidado-${n}`), prompt: `A sheet of exactly six separate head and shoulders portraits in a strict grid of 3 columns and 2 rows, every portrait perfectly centred in its equal square cell with the whole head, hat and hair visible and wide empty margins, nothing touching the cell borders, no grid lines. Everybody looks straight ahead with a very silly expression. Top row, left to right: a pompous old general with an enormous moustache, a uniform and far too many medals; a huge opera soprano singing with her mouth wide open, wearing a horned viking helmet with blonde braids; a skinny dentist with a head mirror and a gigantic smile that shows far too many teeth. Bottom row, left to right: a terrifying tiny mother-in-law with grey hair in a tight bun, crossed eyebrows and round glasses; a fat sleepy bishop with a very tall crooked mitre and a double chin; a shabby stage magician with a collapsed top hat and a pigeon sitting on it. Plain flat uniform dark aubergine background, exactly the same in every cell. ${look}` },
}

// Vozes de catálogo, brasileiras. Vozes clonadas da conta ficam de fora.
const voices = { assassino: 'V4EwucLeOdud0GK978gm', mordomo: 'RGbeQtiShYRDVCrd9b9w', fantasma: 'CstacWqMhJQlnfLPxRG4', papagaio: 'xcNJswC7UcxsIiCuih19',
  // Whoever the life buoy hits by mistake
  swimmer: 'x8FWrDHAK5xiFTJLpnHq', mermaid: 'hd5xzUNI8bF3Lvk3KkTO', fisherman: 'ZYCQDYoXnl78dNdU6JeG',
  // The customs, on the phone
  inspector: 'RJeuT9DsnIXyxLZG6HuV',
  // The plane that reads the sand
  pilot: 'CQvWt7QRuInVGJUccjBp' }

// Quem não é gente passa por um filtro depois: o falecido fica grave e com eco, e o papagaio, fino e apressado.
const filters = {
  fantasma: 'asetrate=44100*0.86,aresample=44100,aecho=0.8:0.7:90|170:0.4|0.25',
  inspector: 'highpass=f=380,lowpass=f=3000,acompressor=threshold=0.1:ratio=6,volume=1.8',
  pilot: 'highpass=f=420,lowpass=f=2900,acrusher=level_in=1:level_out=1:bits=10:mode=log:aa=1,acompressor=threshold=0.1:ratio=6,volume=1.8',
  papagaio: 'asetrate=44100*1.38,aresample=44100,atempo=0.92,acrusher=level_in=1:level_out=1:bits=9:mode=log:aa=1',
}

const effects = {
  'buoy-throw': [1, 'A heavy rubber life ring is thrown hard through the air, big whoosh with a rope unwinding fast, a short effort grunt, starts immediately'],
  'buoy-splash': [1.5, 'A life ring slaps flat onto sea water, one wet smack and splash, close, starts immediately'],
  'buoy-bonk': [1, 'Cartoon rubber life ring bonks somebody on the head, squeaky hollow rubber boing, starts immediately'],
  'melon-squash': [2, 'Cartoon: a heavy rolling melon runs over a person, a squeaky yelp, a wet fruity squish and a body flopping on a wooden floor, starts immediately'],
  'melon-thump': [0.6, 'One heavy hollow watermelon bumps into a wooden wall, short dull knock, starts immediately'],
  'hull-burst': [2, 'A metal ship hull plate pops open, loud metallic pang followed by a strong spraying water jet, starts immediately'],
  'water-jet': [1.5, 'Strong water jet from below hits a person with a comic gurgle and a splash, starts immediately'],
  'ship-crash': [3, 'A big ship scrapes and crashes against a rock, deep metal crunch, plates and glasses fall and break, comic, starts immediately'],
  'rocks-pass': [2, 'A big ship passes very close to rocks, waves washing on stone, a long wooden creak, then a small relieved ship horn toot'],
  // The karaoke night
  'diva-sings': [6, 'A proud, very loud and slightly out of tune opera soprano warms up on a stage: la la la up and down, wobbly vibrato, comic, dry, no instruments, continuous', true],
  'diva-note': [1.1, 'An opera soprano holds one single long high trembling note, comic, dry, no instruments, starts immediately'],
  'diva-scream': [2, 'A furious opera soprano lets out one absurdly high shriek that makes a wine glass crack at the end, comic, starts immediately'],
  'mic-pop': [0.8, 'A microphone is snatched from a hand: cable pop, short squeal of feedback, starts immediately'],
  'glass-clink': [0.6, 'One crystal champagne glass lands on top of another glass, bright delicate clink, dry, starts immediately'],
  'glass-break': [1, 'One crystal glass falls on a wooden table and shatters, small, dry, starts immediately'],
  scorch: [1.1, 'Cartoon trousers catching fire: a quick hot sizzle, a little puff of steam and one tiny surprised squeak at the end, dry, starts immediately'],
  dazzle: [0.9, 'Cartoon bright light in the eyes: a sharp shiny magical ping with a short high ring, starts immediately'],
  'sour-note': [1, 'A person sings one horribly wrong off key note into a karaoke microphone and coughs, comic, starts immediately'],
  'karaoke-band': [10, 'Cheap karaoke machine backing track, cheesy brega keyboard with drum machine, bouncy bass and fake brass, medium tempo, instrumental, no vocals, seamless loop', true],
  // The island that is not on the map
  'map-lay': [0.7, 'A stiff old parchment is slapped flat on a wooden table, dry paper sound, starts immediately'],
  'map-fly': [2, 'A sudden gust of wind blows many papers off a table, loud flapping paper sheets flying away, comic whoosh, starts immediately'],
  'gull-steal': [1.6, 'A rude seagull screams right next to the ear, big wings flap and paper is snatched away, comic, starts immediately'],
  'sand-sink': [0.8, 'A foot sinks into deep wet sand with a soft slurp and a comic plop, dry, starts immediately'],
  'sand-smooth': [0.7, 'A hand smooths dry sand flat with one quick swipe, soft, dry, starts immediately'],
  'plane-pass': [4, 'An old small propeller plane flies low overhead, sputtering engine passing by from left to right, comic, starts immediately'],
  'crab-grab': [1, 'Cartoon crab claws click twice and pinch, followed by a small squeaky boing, starts immediately'],
  'magnet-zap': [1.2, 'Loud electric zap from a metal pipe, sparks, then a small metal part clatters on an iron floor, comic, starts immediately'],
  'magnet-turn': [1.2, 'A big magnetic field shifts: deep wobbling hum with a metallic warble that slides up, starts immediately'],
  'part-fit': [1.2, 'A metal engine part is pushed into place, heavy clunk and three quick ratchet clicks, starts immediately'],
  'hull-heave': [2.5, 'A huge ship hull stuck on sand rocks to one side, long deep metal groan and sand scraping, starts immediately'],
  'hull-settle': [2, 'A huge ship falls back on wet sand with a deep heavy thud, plates and glasses rattle, a sad creak at the end, comic, starts immediately'],
  // The smuggled cheese
  'box-open': [1, 'A small wooden crate lid pops open with a creak and a cartoon spring boing inside, starts immediately'],
  gag: [1.2, 'A person smells something horribly rotten and gags comically, a short disgusted groan and a gulp, starts immediately'],
  'bag-grab': [0.8, 'A heavy suitcase is yanked off a conveyor belt, leather slap and a short effort grunt, starts immediately'],
  smuggled: [1, 'A suitcase slides down a metal chute while somebody whistles innocently two notes, comic, starts immediately'],
  claw: [1, 'A big metal crane claw drops on a chain and clamps shut, heavy mechanical clank, starts immediately'],
  'cheese-drop': [2, 'A giant heavy wheel of cheese falls on a metal floor with a deep soft thud and rolls away rumbling, comic, starts immediately'],
  'chute-splash': [2, 'Something very heavy slides down a metal chute and falls far below into the sea with a big deep splash, starts immediately'],
  'radio-static': [1.5, 'An old ship radio: a burst of static, two beeps and a muffled grumpy voice mumbling gibberish, starts immediately'],
  'hang-up': [0.8, 'An old heavy phone is slammed down, bell rattles once, starts immediately'],
  flies: [5, 'A few fat flies buzz slowly around something smelly, close and dry, continuous, seamless loop', true],
  'belt-hum': [5, 'An old airport conveyor belt runs slowly, soft motor hum with a light regular squeak, continuous, seamless loop', true],
  'crane-motor': [4, 'A small electric overhead crane motor runs, steady low whirr with rattling chain, continuous, seamless loop', true],
  'phone-ring': [3.2, 'An old wall telephone with two metal bells rings loudly, two rings then a short pause, dry, seamless loop', true],
  'livro-puxa': [1, 'An old heavy leather book slides out of a wooden shelf and creaks open, close and dry, starts immediately'],
  'carta-abre': [1, 'A thick old paper envelope is picked up and unfolded, crisp close paper rustle, starts immediately'],
  cuco: [3, 'Absurdly loud broken cuckoo clock: a cartoon cuckoo bird screeches cuckoo twice, with a metal spring boing'],
  trovao: [3.5, 'Close thunder crack, then old mansion electricity powering down with a dying hum'],
  'armario-bate': [1.5, 'Frantic knocking from inside a big wooden wardrobe, wood rattling'],
  'armario-fecha': [1.5, 'Heavy wooden wardrobe door slams shut and an old key turns in the lock'],
  tropeco: [2.5, 'Cartoon clumsy tall man trips and falls down, crash of pots and pans, one plate keeps spinning'],
  batida: [2, 'One single deep strike of a huge old grandfather clock, ominous low gong with a short metallic tail, starts immediately'],
  passos: [4, 'Slow heavy squeaky boots walking on creaky wooden floor, steady pace', true],
  'chega-corredor': [2, 'Heavy old wooden door bangs open against the wall in a mansion corridor, loud slam with echo, starts immediately'],
  'chega-lareira': [2.5, 'Rubble and soot falling down a chimney, a thud inside the fireplace, then a man coughs twice'],
  'chega-escada': [2.5, 'Old wooden staircase creaking loudly step by step under very heavy slow boots, upstairs, starts immediately'],
  'chega-cozinha': [2.5, 'Kitchen back door bursts open and a stack of pots and pans crashes on a tiled floor, starts immediately'],
  'chega-janela': [2.5, 'Window shutters burst open, howling night wind blows in, glass rattles, starts immediately'],
  'chega-porao': [2.5, 'Heavy chains dragged on stone and a cellar trapdoor creaking open, deep echo, starts immediately'],
  'chega-sotao': [2.5, 'Heavy trunk dragged across wooden floorboards in the attic above, then two loud thumps, starts immediately'],
  choque: [1.2, 'Comedic electric shock zap with a cartoon buzz and a small pop, starts immediately'],
  nhac: [1.2, 'Cartoon character greedily peels and gobbles a banana, wet munching and one gulp, starts immediately'],
  escorrega: [1.6, 'Classic cartoon slip on a banana peel: quick slide whistle, squelch and a heavy body thud on wood, starts immediately'],
  fareja: [3, 'A big creature with a long nose sniffs around suspiciously, several loud funny cartoon sniffs, very close, starts immediately'],
  soluco: [0.8, 'One single loud funny cartoon hiccup, starts immediately'],
  gole: [2, 'Slurping thick hot soup from a ladle, one big gulp, then a silly magical bubbling gurgle in the belly, starts immediately'],
  sino: [2.4, 'Old brass dinner hand bell rung urgently four times by a grumpy butler, bright, slightly comic, starts immediately'],
  guizo: [0.5, 'One single short jingle of a small cat collar bell, one step, dry, close, starts immediately'],
  // O jantar do general: as teclas do piano, que também são a música do disco
  'bicho-vaca': [1, 'One single short loud funny cartoon cow moo, dry, starts immediately'],
  'bicho-galo': [1.2, 'One single short loud funny cartoon rooster crow, slightly out of tune, dry, starts immediately'],
  'bicho-porco': [0.8, 'One single short loud funny cartoon pig oink, dry, starts immediately'],
  'bicho-pato': [0.6, 'One single short loud funny cartoon duck quack, dry, starts immediately'],
  'bicho-gato': [0.9, 'One single short loud grumpy cartoon cat meow, dry, starts immediately'],
  'bicho-burro': [1.4, 'One single short loud funny cartoon donkey hee-haw, dry, starts immediately'],
  pratos: [2.8, 'A posh dinner party turns into a food fight: outraged gasps, many plates and cutlery thrown and shattering, one fork rolls at the end, cartoon'],
  cristal: [2.2, 'A metal tray full of crystal glasses crashes on a stone floor, huge shatter, then one last glass rolls and tips over, comic, starts immediately'],
  tintim: [1.6, 'Many crystal glasses clink together in a cheerful toast, bright, starts immediately'],
  balanco: [2, 'Crystal glasses on a metal tray rattle and clink nervously, unsteady hands, close and dry', true],
  arroto: [1.6, 'A big iron cauldron of thick soup bubbles and lets out one enormous comic burp, then spits, starts immediately'],
  plop: [0.9, 'Something heavy drops into thick hot soup, one deep funny plop with a bubble, starts immediately'],
  espirro: [1.8, 'A big old wooden chest sneezes like a grumpy old man, cartoon, dust puff, lid clatters'],
  'porta-range': [2.2, 'Old key turns in a rusty lock, then a heavy door creaks open slowly and comically long'],
  'luz-volta': [2.5, 'Old electric generator coughs, sputters and starts, then lights buzz on one after another'],
  grito: [3.5, 'Over the top theatrical opera scream, comedic, ends abruptly with a plate breaking'],
  // Os enredos novos da mansão
  vaia: [2, 'A small snobbish theater audience boos and one person blows a raspberry, comic, starts immediately'],
  latido: [0.9, 'One tiny spoiled poodle barks twice, high pitched, ridiculous, dry, starts immediately'],
  baque: [1.4, 'A heavy wooden coffin drops on a wooden floor with a deep thud, then the lid claps once, comic, starts immediately'],
  carimbo: [0.7, 'One big wooden rubber stamp slammed hard on a paper on a wooden desk, dry, starts immediately'],
  fogo: [1.4, 'A sheet of paper suddenly bursts into flames with a whoosh, someone puffs it out, comic, starts immediately'],
  fosforo: [0.9, 'A match strikes and flares, lighting a candle, close and dry, starts immediately'],
  sopro: [0.8, 'One quick breath blows out a candle, tiny sizzle, close and dry, starts immediately'],
  risada: [2, 'A ghost laughs mockingly in an echoing room, silly, theatrical, starts immediately'],
  // O hotel na neve
  'toc-toc': [0.8, 'Three quick polite knocks on a wooden hotel room door, dry, starts immediately'],
  plaquinha: [0.6, 'A small cardboard door hanger sign is hung on a metal door handle, light clack, dry, starts immediately'],
  alarme: [1.8, 'An old hotel fire alarm bell rings wildly and then breaks with a metal spring boing, comic, starts immediately'],
  agua: [1.5, 'An old washing machine opens and spits out a big gush of water with a wet splash and a burp, comic, starts immediately'],
  chiado: [1, 'An old iron radiator valve turns with a squeak and steam hisses, dry, starts immediately'],
  apito: [2, 'A giant boiler whistles like an angry kettle, louder and louder, then lets the steam go with a sigh, comic, starts immediately'],
  bocejo: [1.6, 'A man wakes up startled with a snort and lets out one long silly yawn, comic, starts immediately'],
  ronco: [1.8, 'One enormous cartoon snore that ends in a little whistle, comic, starts immediately'],
  foto: [1, 'An old flash bulb camera goes off, magnesium pop and shutter clack, dry, starts immediately'],
  caixa: [1.2, 'An antique cash register rings its bell and the drawer shoots open with coins rattling, dry, starts immediately'],
  ding: [0.9, 'One old hotel elevator arrival bell, single bright ding, starts immediately'],
  elevador: [3, 'A very old hotel elevator starts: door grate slides shut, motor strains and groans, cables creak, starts immediately'],
  pinguim: [0.9, 'One small indignant penguin honks like a broken trumpet, comic, dry, starts immediately'],
  'chega-porta': [2.5, 'Heavy front door of a mountain hotel blown open, howling blizzard wind rushes in, boots stamp snow off, starts immediately'],
  'chega-elevador': [2.5, 'Old hotel elevator dings cheerfully, the metal grate slides open slowly, one heavy boot steps out, ominous, starts immediately'],
  'chega-esqui': [2.5, 'Someone slides fast on skis over snow, then crashes through a wooden door with skis and poles clattering, starts immediately'],
  'chega-quartos': [2.5, 'Upstairs hotel corridor: a room door slams open, then slow heavy boots creak on carpeted floorboards, starts immediately'],
  'chega-servico': [2.5, 'A rusty metal service door bangs open in a concrete basement and a bucket rolls down some steps, echo, starts immediately'],
  vitoria: [4, 'Short silly triumphant fanfare played by a slightly out of tune brass band, with one kazoo'],
}

const music = {
  'musica-perigo': [40, 'Dark suspense underscore for hiding from a killer inside a pitch-black mansion. Low cello and double bass ostinato like slow heavy footsteps, muffled heartbeat drum, scraping bowed metal, dissonant high string tremolo, distant low brass swells. 100 bpm, minor key, menacing and tight, instrumental, steady level, no intro and no ending, loopable.'],
  'musica-hotel': [75, 'Dark comic ambient score for exploring a haunted snowbound mountain hotel at night. Slow detuned accordion and zither playing a sad alpine waltz in a minor key, deep sustained cello and double bass drones, howling wind outside, distant muffled cowbell, sparse music box, faint out of tune yodel far away. Mysterious, uneasy and a little ridiculous, seamless loop, no drums'],
  'musica-casa': [90, 'Dark gothic ambient score for exploring a haunted mansion at night. Slow detuned music box playing a sad waltz, deep sustained cello and double bass drones, distant creaking wood, faint ghostly choir, sparse felt piano notes with long reverb. 60 bpm, minor key, eerie, sombre and quiet, instrumental, no drums, steady level, no intro and no ending, loopable.'],
}

const report = []
const wanted = (name, file) => only.some((part) => name.includes(part)) && !existsSync(new URL(file, root))

async function call(url, headers, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 300)}`)
  return res
}

async function makeImage(name, { model = 'gpt-image-2.6-flare', size, width, prompt }) {
  const res = await call('https://api.openai.com/v1/images/generations',
    { authorization: `Bearer ${process.env.OPENAI_APIKEY}` },
    { model, prompt, size, quality: 'medium', output_format: 'jpeg', output_compression: 90 })
  const { data } = await res.json()
  const file = new URL(`public/img/${name}.jpg`, root)
  await writeFile(file, Buffer.from(data[0].b64_json, 'base64'))
  execFileSync('sips', ['-Z', String(width), '-s', 'formatOptions', '78', file.pathname], { stdio: 'ignore' })
}

async function makeReference(name, { from, prompt, size = '1024x1536' }) {
  const form = new FormData()
  for (const [key, value] of Object.entries({ model: 'gpt-image-2.6-sunburst', prompt, size, quality: 'high', output_format: 'png' })) form.append(key, value)
  form.append('image[]', new Blob([readFileSync(new URL(from, root))], { type: 'image/jpeg' }), 'capa.jpg')
  const res = await fetch('https://api.openai.com/v1/images/edits', {
    method: 'POST', headers: { authorization: `Bearer ${process.env.OPENAI_APIKEY}` }, body: form,
  })
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 300)}`)
  const { data } = await res.json()
  await writeFile(new URL(`../${name}.png`, root), Buffer.from(data[0].b64_json, 'base64'))
}

async function makeCover(name, { from, size, prompt, clear = false }) {
  const form = new FormData()
  const spec = { model: 'gpt-image-2.6-sunburst', prompt, size, quality: 'high', output_format: 'webp', output_compression: 84, background: clear ? 'transparent' : 'opaque' }
  for (const [key, value] of Object.entries(spec)) form.append(key, value)
  for (const file of from) form.append('image[]', new Blob([readFileSync(new URL(`../${file}`, root))], { type: 'image/jpeg' }), file.split('/').at(-1))
  const res = await fetch('https://api.openai.com/v1/images/edits', {
    method: 'POST', headers: { authorization: `Bearer ${process.env.OPENAI_APIKEY}` }, body: form,
  })
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 300)}`)
  const { data } = await res.json()
  await writeFile(new URL(`public/img/${name}.webp`, root), Buffer.from(data[0].b64_json, 'base64'))
}

function makeFace(name, [side, x, y]) {
  const size = 384
  const from = new URL(`../modelos/${name}/referencia.png`, root).pathname
  const to = new URL(`public/img/rosto-${name}.jpg`, root).pathname
  const raw = ['-f', 'rawvideo', '-pix_fmt', 'rgb24']
  const px = execFileSync('ffmpeg', ['-v', 'error', '-i', from, '-vf', `crop=${side}:${side}:${x}:${y},scale=${size}:${size}:flags=lanczos`, ...raw, '-'], { maxBuffer: size * size * 4 })

  // O fundo cinza vira a cor da sala de espera. Só o que encosta na borda, para não furar olho nem chapéu.
  const gray = [px[0], px[1], px[2]]
  const far = (i) => Math.max(...gray.map((c, k) => Math.abs(px[i * 3 + k] - c)))
  const seen = new Uint8Array(size * size)
  const queue = []
  const visit = (i) => {
    if (seen[i] || far(i) > 26) return
    seen[i] = 1
    queue.push(i)
  }
  for (let k = 0; k < size; k++) for (const i of [k, k * size, k * size + size - 1]) visit(i)
  while (queue.length) {
    const i = queue.pop()
    if (i % size) visit(i - 1)
    if (i % size < size - 1) visit(i + 1)
    if (i >= size) visit(i - size)
    if (i < size * (size - 1)) visit(i + size)
  }
  for (let i = 0; i < seen.length; i++) if (seen[i]) px.set([0x4a, 0x30, 0x59], i * 3)
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...raw, '-s', `${size}x${size}`, '-i', '-', '-vf', 'scale=192:192:flags=area', '-q:v', '3', to], { input: px })
}

async function makeSheet(file, { columns, names, prompt }) {
  const res = await call('https://api.openai.com/v1/images/generations',
    { authorization: `Bearer ${process.env.OPENAI_APIKEY}` },
    { model: 'gpt-image-2.6-sunburst', prompt, size: '1536x1024', quality: 'high', output_format: 'png' })
  const { data } = await res.json()
  await mkdir(new URL('../arte/', root), { recursive: true })
  await writeFile(new URL(`../${file}`, root), Buffer.from(data[0].b64_json, 'base64'))
  const [w, h] = [1536 / columns, 1024 / Math.ceil(names.length / columns)]
  const side = Math.min(w, h)
  names.forEach((name, i) => {
    const [x, y] = [(i % columns) * w + (w - side) / 2, Math.floor(i / columns) * h + (h - side) / 2]
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', new URL(`../${file}`, root).pathname, '-vf', `crop=${side}:${side}:${x}:${y},scale=192:192:flags=area`, '-q:v', '3', new URL(`public/img/${name}.jpg`, root).pathname])
  })
}

const eleven = { 'xi-api-key': process.env.ELEVENLABS_APIKEY }
const api = 'https://api.elevenlabs.io/v1'

async function credits() {
  const res = await fetch(`${api}/user/subscription`, { headers: eleven })
  if (!res.ok) throw new Error(`assinatura da ElevenLabs: ${res.status}`)
  const s = await res.json()
  return s.character_limit - s.character_count
}

/** Sobe o som até o pico quase encostar no máximo: a ElevenLabs entrega alguns efeitos baixinhos demais. */
function raise(file) {
  const { stderr } = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' })
  const gain = -1 - Number(/max_volume: (\S+) dB/.exec(stderr)?.[1])
  if (!(gain > 1)) return
  const old = readFileSync(file)
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', '-', '-af', `volume=${gain}dB`, '-b:a', '64k', file], { input: old })
}

/** Corta o silêncio das pontas. As falas do apagão tocam em fila, e cada meio segundo conta. */
function trim(file) {
  const edge = 'silenceremove=start_periods=1:start_threshold=-38dB:start_silence=0.03'
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', '-', '-af', `${edge},areverse,${edge},areverse`, '-b:a', '64k', file], { input: readFileSync(file) })
}

/** Põe a voz no corpo de quem não tem corpo. */
function disguise(file, filter) {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', '-', '-af', filter, '-b:a', '64k', file], { input: readFileSync(file) })
}

async function makeAudio(name, url, body) {
  const res = await call(url, eleven, body)
  const file = new URL(`public/audio/${name}.mp3`, root)
  await writeFile(file, Buffer.from(await res.arrayBuffer()))
  if (name in effects) raise(file.pathname)
  const filter = filters[lines[name]?.by]
  if (filter) disguise(file.pathname, filter)
  if (name === 'dica-apagao' || name.startsWith('lugar-')) trim(file.pathname)
  // O saldo da conta demora a atualizar; o custo real vem no cabeçalho da resposta.
  return Number(res.headers.get('character-cost') ?? NaN)
}

const imageJobs = Object.entries(images)
  .filter(([name]) => wanted(name, `public/img/${name}.jpg`))
  .map(([name, spec]) => makeImage(name, spec).then(
    () => report.push(`imagem ${name}`),
    (e) => report.push(`FALHOU imagem ${name}: ${e.message}`)))

imageJobs.push(...Object.entries(references)
  .filter(([name]) => wanted(name, `../${name}.png`))
  .map(([name, spec]) => makeReference(name, spec).then(
    () => report.push(`referência ${name}`),
    (e) => report.push(`FALHOU referência ${name}: ${e.message}`))))

imageJobs.push(...Object.entries(covers)
  .filter(([name]) => wanted(name, `public/img/${name}.webp`))
  .map(([name, spec]) => makeCover(name, spec).then(
    () => report.push(`capa ${name}`),
    (e) => report.push(`FALHOU capa ${name}: ${e.message}`))))

imageJobs.push(...Object.entries(sheets)
  .map(([name, spec]) => [name, `arte/${name}.png`, spec])
  .filter(([name, file]) => wanted(name, `../${file}`))
  .map(([name, file, spec]) => makeSheet(file, spec).then(
    () => report.push(`folha ${name}`),
    (e) => report.push(`FALHOU folha ${name}: ${e.message}`))))

await Promise.all(imageJobs)
for (const [name, crop] of Object.entries(faces)) {
  if (!wanted(`rosto-${name}`, `public/img/rosto-${name}.jpg`)) continue
  makeFace(name, crop)
  report.push(`rosto ${name}`)
}

const lines = JSON.parse(readFileSync(new URL('src/lines.json', root)))
const audioJobs = [
  ...Object.entries(lines).map(([name, l]) => [name, `${api}/text-to-speech/${voices[l.by ?? 'assassino']}?output_format=mp3_44100_64`,
    { text: l.voice, model_id: 'eleven_v4', language_code: 'pt' }]),
  ...Object.entries(effects).map(([name, [seconds, text, loop = false]]) => [name, `${api}/sound-generation?output_format=mp3_44100_64`,
    { text, duration_seconds: seconds, loop, prompt_influence: 0.5, model_id: 'eleven_text_to_sound_v3' }]),
  ...Object.entries(music).map(([name, [seconds, prompt]]) => [name, `${api}/music?output_format=mp3_44100_96`,
    { prompt, music_length_ms: seconds * 1000, force_instrumental: true, model_id: 'music_v2_5' }]),
].filter(([name]) => wanted(name, `public/audio/${name}.mp3`))

if (audioJobs.length) {
  const left = await credits()
  let spent = 0
  const musicRate = 14 // créditos por segundo; a resposta de música não informa o custo
  for (const [name, url, body] of audioJobs) {
    const seconds = (body.music_length_ms ?? 0) / 1000
    const next = spent + musicRate * seconds
    if (next >= audioBudget || left - next < 500) {
      report.push(`PULOU ${name}: passaria do limite de créditos`)
      continue
    }
    try {
      const cost = (await makeAudio(name, url, body)) || Math.ceil(musicRate * seconds)
      report.push(`som ${name} (${cost} créditos)`)
      spent += cost
    } catch (e) {
      report.push(`FALHOU som ${name}: ${e.message}`)
    }
  }
  report.push(`ElevenLabs: ${spent} créditos gastos, cerca de ${left - spent} restantes`)
}
console.log(report.join('\n') || 'Nada para gerar.')
if (report.some((r) => r.startsWith('FALHOU'))) process.exitCode = 1
