package game

// The plan of the mansion: cellar (-1), ground floor (0), upstairs (1) and attic (2). In metres.

const (
	halfWall = 0.15
	wallTall = 3.2
	doorTall = 2.3
	railTall = 0.95
)

// wall is a piece of wall; lintel is what goes above a doorway.
func wall(x1, z1, x2, z2 float64) Box {
	return Box{Kind: kindWall, X1: x1, Z1: z1, X2: x2, Z2: z2, H: wallTall}
}

func lintel(x1, z1, x2, z2 float64) Box {
	return Box{Kind: kindWall, X1: x1, Z1: z1, X2: x2, Z2: z2, Y: doorTall, H: wallTall - doorTall}
}

// rail is the railing around a stairwell: people can see over it.
func rail(x1, z1, x2, z2 float64) Box {
	return Box{Kind: "handrail", X1: x1, Z1: z1, X2: x2, Z2: z2, H: railTall}
}

func door(id string, x1, z1, x2, z2 float64) Box {
	return Box{Kind: kindDoor, ID: id, X1: x1, Z1: z1, X2: x2, Z2: z2, H: doorTall}
}

func item(kind string, x1, z1, x2, z2, h float64) Box {
	return Box{Kind: kind, X1: x1, Z1: z1, X2: x2, Z2: z2, H: h}
}

// shell are the four outer walls of a level.
func shell(x1, z1, x2, z2 float64) []Box {
	const t = halfWall
	return []Box{
		wall(x1-t, z1-t, x2+t, z1+t), wall(x1-t, z2-t, x2+t, z2+t),
		wall(x1-t, z1+t, x1+t, z2-t), wall(x2-t, z1+t, x2+t, z2-t),
	}
}

// story adds a level to the house.
func (h *House) story(f Floor, boxes []Box, objects []Object) {
	h.Floors = append(h.Floors, f)
	for _, b := range append(shell(f.X1, f.Z1, f.X2, f.Z2), boxes...) {
		b.F = f.F
		h.Boxes = append(h.Boxes, b)
	}
	for _, o := range objects {
		o.F = f.F
		h.Objects = append(h.Objects, o)
	}
}

func thing(id, kind, label string, x, y, z float64) Object {
	return Object{ID: id, Kind: kind, Label: label, X: x, Y: y, Z: z}
}

// place is thing with a level, for what a plot puts in the house.
func place(f int, id, kind, label string, x, y, z float64) Object {
	o := thing(id, kind, label, x, y, z)
	o.F = f
	return o
}

func mansionHouse() House {
	const t = halfWall
	h := House{Stairs: []Stair{
		{F: 0, X1: 7.3, Z1: t, X2: 11.85, Z2: 1.9, DX: 1},
		{F: 1, X1: 17.5, Z1: t, X2: 22, Z2: 1.8, DX: 1},
		{F: -1, X1: 17, Z1: 18.2, X2: 21.5, Z2: 19.85, DX: -1},
	}}

	h.story(Floor{0, "Térreo", 0, 0, 24, 20}, []Box{
		// Between the hall and the library, with a doorway
		wall(12-t, t, 12+t, 4.2), wall(12-t, 5.8, 12+t, 10+t), lintel(12-t, 4.2, 12+t, 5.8),
		// Between the rooms and the corridor
		wall(t, 10-t, 5, 10+t), wall(7, 10-t, 12-t, 10+t), wall(12+t, 10-t, 17, 10+t), wall(19, 10-t, 24-t, 10+t),
		lintel(5, 10-t, 7, 10+t), lintel(17, 10-t, 19, 10+t),
		// Between the corridor, the dining room and the kitchen
		wall(t, 13-t, 3, 13+t), wall(5, 13-t, 14, 13+t), wall(16, 13-t, 24-t, 13+t),
		lintel(3, 13-t, 5, 13+t), lintel(14, 13-t, 16, 13+t),
		// Between the dining room and the kitchen
		wall(11-t, 13+t, 11+t, 15.6), wall(11-t, 17.2, 11+t, 20-t), lintel(11-t, 15.6, 11+t, 17.2),

		// Hall
		item("stair-side", 7.3, 1.9, 11.85, 2, 2.4),
		item("clock", 4.6, t, 5.6, 0.7, 2.7),
		item("table", 3.6, 4.2, 5.4, 5.4, 0.8),
		item("sofa", 8.6, 7.8, 10.6, 8.7, 0.85),
		item("fireplace", t, 5.2, 0.7, 6.8, 2),
		item("lever", t, 8.3, 0.4, 8.7, 1.4),
		item("wardrobe", 10.95, 6.4, 11.85, 7.5, 2.3),

		// Library
		item("bookcase", 13, t, 23.4, 0.6, 2.6),
		item("bookcase", 15, 3, 18, 3.5, 2.2),
		item("bookcase", 15, 6.2, 17.4, 6.7, 2.2),
		item("table", 20.6, 6.2, 22.4, 7.2, 0.8),
		item("armchair", 21.4, 3.2, 22.3, 4.1, 1),
		item("safe", 23.15, 4.8, 23.85, 5.6, 1.1),
		item("wardrobe", 12.15, 7.4, 13.05, 8.5, 2.3),

		// Corridor
		item("sideboard", 9, t+10, 10.2, 10.65, 0.9),
		item("sideboard", 13.8, t+10, 15, 10.65, 0.9),
		item("wardrobe", 11.45, 11.95, 12.55, 12.85, 2.3),
		item("trunk", 20.8, 12.15, 22, 12.85, 0.7),

		// Dining room
		item("dining-table", 3.2, 15.6, 7.8, 17.2, 0.8),
		item("china-cabinet", 4.5, 19.2, 7.5, 19.85, 2.2),
		item("piano", 8.6, 18.6, 10.6, 19.85, 1.1),
		item("wardrobe", t, 15.4, 1.05, 16.5, 2.3),

		// Cozinha
		item("stove", 19, t+13, 20.6, 13.85, 0.95),
		item("worktop", 20.6, t+13, 23, 13.85, 0.9),
		item("worktop", 14.6, 15.6, 17.4, 16.6, 0.9),
		item("larder", 11.15, 18.6, 12.6, 19.85, 2.3),
		item("wardrobe", 22.95, 17, 23.85, 18.1, 2.3),

		// Way down to the cellar, closed by a door
		wall(16.85, 18.05, 21.65, 18.2), wall(21.5, 18.2, 21.65, 20-t),
		door("door-cellar", 16.85, 18.2, 17, 19.85), lintel(16.85, 18.2, 17, 19.85),
	}, []Object{
		thing("door-cellar", kindDoor, "a porta do porão", 16.8, 1.1, 19),

		// To play tricks on the others
		thing("fruit-bowl-dinner", kindFruit, "a fruteira", 6.1, 0.8, 16.4),
		thing("fruit-bowl-kitchen", kindFruit, "a fruteira", 17.14, 0.9, 16.1),
		thing("cauldron", kindSoup, "o caldeirão", 19.44, 1.2, 13.9),

		thing("hall-table", kindHide, "embaixo da mesa do hall", 4.5, 0.5, 4.2),
		thing("drape", kindHide, "atrás da cortina", 0.35, 1.4, 3),
		thing("sofa", kindHide, "atrás do sofá", 9.6, 0.6, 8.75),
		thing("library-table", kindHide, "embaixo da escrivaninha", 21.5, 0.5, 7.2),
		thing("trunk", kindHide, "dentro do baú", 21.4, 0.6, 12.1),
		thing("dining-table", kindHide, "embaixo da mesa de jantar", 5.5, 0.5, 15.6),
		thing("larder", kindHide, "dentro da despensa", 11.9, 1.4, 18.55),

		thing("wardrobe-1", kindCloset, "o armário do hall", 10.9, 1.3, 6.95),
		thing("wardrobe-2", kindCloset, "o armário da biblioteca", 13.1, 1.3, 7.95),
		thing("wardrobe-3", kindCloset, "o armário do corredor", 12, 1.3, 11.9),
		thing("wardrobe-4", kindCloset, "o armário da sala de jantar", 1.1, 1.3, 15.95),
		thing("wardrobe-5", kindCloset, "o armário da cozinha", 22.9, 1.3, 17.55),
	})

	h.story(Floor{1, "Andar de cima", 0, 0, 24, 13}, []Box{
		// Between the gallery and the bedrooms
		wall(t, 4-t, 3, 4+t), wall(4.6, 4-t, 9.7, 4+t), wall(11.3, 4-t, 16, 4+t), wall(17.6, 4-t, 24-t, 4+t),
		lintel(3, 4-t, 4.6, 4+t), lintel(9.7, 4-t, 11.3, 4+t), lintel(16, 4-t, 17.6, 4+t),
		wall(8-t, 4+t, 8+t, 13-t), wall(13-t, 4+t, 13+t, 13-t),
		// Opening of the stairs that come from the hall
		rail(7.2, 1.9, 11.85, 2), rail(7.2, t, 7.3, 1.9),
		// Way up to the attic, closed by a door
		wall(17.35, 1.8, 22.15, 1.95), wall(22, t, 22.15, 1.8),
		door("door-attic", 17.35, t, 17.5, 1.8), lintel(17.35, t, 17.5, 1.8),

		// The countess's bedroom
		item("bed", 0.3, 7.5, 2.6, 9.7, 0.7),
		item("nightstand", 0.3, 10.1, 0.9, 10.7, 0.6),
		item("vanity", 5.5, 12.2, 7.3, 12.85, 0.8),
		item("wardrobe", 6.95, 5.4, 7.85, 6.5, 2.3),

		// Bathroom
		item("bathtub", 10.5, 11.5, 12.7, 12.7, 0.65),
		item("sink", 8.15, 7.5, 8.7, 8.7, 0.9),
		item("toilet", 12.15, 6.5, 12.85, 7.1, 0.5),
		item("folding-screen", 10.4, 9.3, 12.2, 9.4, 1.8),

		// The general's bedroom
		item("bed", 21.4, 7.5, 23.7, 9.7, 0.7),
		item("nightstand", 23.1, 10.1, 23.7, 10.7, 0.6),
		item("table", 16.6, 8, 18.8, 9.4, 0.8),
		item("bookcase", 17, 12.4, 20.5, 12.85, 2.2),
		item("armor", 13.3, 11.7, 14.2, 12.6, 2),
		item("wardrobe", 13.15, 5.6, 14.05, 6.7, 2.3),
	}, []Object{
		thing("door-attic", kindDoor, "a porta do sótão", 17.3, 1.1, 1),
		thing("fruit-bowl-general", kindFruit, "a fruteira", 17.95, 0.8, 8.7),
		thing("bed", kindHide, "embaixo da cama", 2.65, 0.3, 8.6),
		thing("bathtub", kindHide, "dentro da banheira", 11.6, 0.5, 11.45),
		thing("armor", kindHide, "atrás da armadura", 14.25, 1.2, 12.1),
		thing("wardrobe-6", kindCloset, "o armário da condessa", 6.9, 1.3, 5.95),
		thing("wardrobe-7", kindCloset, "o armário do general", 14.1, 1.3, 6.15),
	})

	h.story(Floor{2, "Sótão", 8, 0, 24, 10}, []Box{
		rail(17.4, 1.8, 22, 1.9), rail(17.4, t, 17.5, 1.8),
		item("chest", 14.6, 4.4, 16.4, 5.4, 0.8),
		item("mannequins", 9.4, 0.8, 11.4, 1.9, 1.8),
		item("boxes", 11.5, 7.4, 13.5, 9, 1.6),
		item("boxes", 19.5, 6.6, 21.5, 8.5, 1.7),
	}, []Object{
		thing("mannequins", kindHide, "entre os manequins", 10.4, 1.4, 1.95),
	})

	h.story(Floor{-1, "Porão", 6, 8, 24, 20}, []Box{
		item("stair-side", 16.9, 18.1, 21.5, 18.2, 2.4), item("stair-side", 16.9, 18.2, 17, 19.85, 3.2),
		item("fuse-box", 6.15, 11.5, 6.4, 12.7, 1.9),
		item("fuse-box", 23.6, 10, 23.85, 11.2, 1.9),
		item("wine-cellar", 8.5, 10.5, 9, 16, 2.2),
		item("wine-cellar", 11, 10.5, 11.5, 16, 2.2),
		item("wine-cellar", 13.5, 10.5, 14, 16, 2.2),
		item("boiler", 19.5, 8.3, 21.5, 9.8, 2.4),
		item("barrels", 14.8, 18.7, 16.2, 19.8, 1.1),
		item("column", 17, 12.5, 17.6, 13.1, wallTall),
		item("column", 17, 15, 17.6, 15.6, wallTall),
		item("column", 21, 14, 21.6, 14.6, wallTall),
	}, []Object{
		thing("cask", kindHide, "dentro do barril", 15.5, 0.8, 18.65),
	})
	return h
}
