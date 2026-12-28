package game

import "fmt"

// The cruise ship plan: engine room (-1), salon (0), cabins (1) and the open-air deck (2). Everything is in meters.
// The bow points to -x, so port is +z and starboard is -z. The waves tilt the ship along z.

const (
	shipLong  = 30.0
	hullWide  = 13.0 // engine room and salon
	upperWide = 12.0 // cabins and deck

	cabinWide  = 4.5
	cabinsFrom = 4.5 // where the captain's cabin ends
	cabinsTo   = cabinsFrom + 4*cabinWide
	aisleNorth = 5.0 // the corridor between the two rows of cabins
	aisleSouth = 7.0

	bulwarkTall = 1.15
)

const (
	kindBulwark = "bulwark"
	kindBucket  = "bucket" // where the killer runs to when he gets seasick
)

// cabinAt tells where a cabin starts along the ship and where the middle of its doorway is. 1 to 4 are to starboard, 5 to 8 to port.
func cabinAt(n int) (x, middle float64) {
	x = cabinsFrom + float64((n-1)%4)*cabinWide
	return x, x + 1.35
}

// cabinSpot turns a point measured from the outer wall into house coordinates, so both rows mirror each other.
func cabinSpot(n int, x, fromHull float64) (float64, float64) {
	start, _ := cabinAt(n)
	if n <= 4 {
		return start + x, fromHull
	}
	return start + x, upperWide - fromHull
}

func cabinItem(n int, kind string, x1, near, x2, far, h float64) Box {
	ax, az := cabinSpot(n, x1, near)
	bx, bz := cabinSpot(n, x2, far)
	return item(kind, ax, min(az, bz), bx, max(az, bz), h)
}

func cabinThing(n int, id, kind, label string, x, y, fromHull float64) Object {
	px, pz := cabinSpot(n, x, fromHull)
	return thing(id, kind, label, px, y, pz)
}

// cabins builds both rows. A cabin has either a closet or a dresser, and a bunk either way.
func cabins(closets map[int]string, bunks []int) ([]Box, []Object) {
	const t = halfWall
	var boxes []Box
	var objects []Object
	for _, z := range []float64{aisleNorth, aisleSouth} {
		first := 1
		if z == aisleSouth {
			first = 5
		}
		from := cabinsFrom + t
		for n := first; n < first+4; n++ {
			_, middle := cabinAt(n)
			boxes = append(boxes, wall(from, z-t, middle-0.75, z+t), lintel(middle-0.75, z-t, middle+0.75, z+t))
			from = middle + 0.75
		}
		boxes = append(boxes, wall(from, z-t, cabinsTo-t, z+t))
	}
	for n := 1; n <= 8; n++ {
		boxes = append(boxes, cabinItem(n, "bunk", 2.2, t, 4.2, 1.1, 1.75))
		objects = append(objects, cabinThing(n, fmt.Sprintf("lodger-%d", n), kindGuest, fmt.Sprintf("a porta da cabine %d", n), 3.2, 0.9, 1.15))
		if id := closets[n]; id != "" {
			boxes = append(boxes, cabinItem(n, "wardrobe", t, 1.1, 1.05, 2.2, 2.3))
			objects = append(objects, cabinThing(n, id, kindCloset, fmt.Sprintf("o armário da cabine %d", n), 1.1, 1.3, 1.65))
		} else {
			boxes = append(boxes, cabinItem(n, "dresser", t, 1.1, 0.65, 2.4, 0.8))
		}
		// Neighbors share a wall. The middle ones also share a doorway, so the corridor is never the only way out.
		switch {
		case n == 1 || n == 5:
		case n == 3 || n == 7:
			a, b := cabinItem(n, kindWall, -t, t, t, 2.6, wallTall), cabinItem(n, kindWall, -t, 4.1, t, aisleNorth-t, wallTall)
			gap := cabinItem(n, kindWall, -t, 2.6, t, 4.1, wallTall)
			boxes = append(boxes, a, b, lintel(gap.X1, gap.Z1, gap.X2, gap.Z2))
		default:
			boxes = append(boxes, cabinItem(n, kindWall, -t, t, t, aisleNorth-t, wallTall))
		}
	}
	for _, n := range bunks {
		objects = append(objects, cabinThing(n, fmt.Sprintf("bunk-%d", n), kindHide, fmt.Sprintf("embaixo do beliche da cabine %d", n), 3.2, 0.3, 1.15))
	}
	return boxes, objects
}

// named gives an id to a box, so a plot can take it away.
func named(id string, b Box) Box {
	b.ID = id
	return b
}

func bucket(x, z float64) Object {
	return thing(fmt.Sprintf("bucket-%g-%g", x, z), kindBucket, "o balde", x, 0.3, z)
}

// deck adds a floor under the open sky: a bulwark all around instead of walls, so nobody ends up in the sea.
func (h *House) deck(f Floor, boxes []Box, objects []Object) {
	walls := len(h.Boxes)
	h.story(f, boxes, objects)
	for i := walls; i < walls+4; i++ { // the shell comes first
		h.Boxes[i].Kind, h.Boxes[i].H = kindBulwark, bulwarkTall
	}
}

func cruiseHouse() House {
	const t = halfWall
	h := House{Stairs: []Stair{
		{F: 0, X1: 23.6, Z1: t, X2: 28.15, Z2: 1.9, DX: 1},
		{F: 1, X1: 23.6, Z1: 10.1, X2: 28.15, Z2: upperWide - t, DX: 1},
		{F: -1, X1: 23.5, Z1: 11.2, X2: 28.05, Z2: hullWide - t, DX: -1},
	}}

	h.story(Floor{0, "Salão", 0, 0, shipLong, hullWide}, []Box{
		// Between the starboard rooms and the port ones
		wall(t, 7.3-t, 2.2, 7.3+t), wall(3.8, 7.3-t, 10.5, 7.3+t), wall(12.5, 7.3-t, 17.5, 7.3+t), wall(19.3, 7.3-t, 27.4, 7.3+t), wall(29.2, 7.3-t, shipLong-t, 7.3+t),
		lintel(2.2, 7.3-t, 3.8, 7.3+t), lintel(10.5, 7.3-t, 12.5, 7.3+t), lintel(17.5, 7.3-t, 19.3, 7.3+t), lintel(27.4, 7.3-t, 29.2, 7.3+t),
		// Dressing room and stage
		wall(6-t, t, 6+t, 4.4), wall(6-t, 6.2, 6+t, 7.3-t), lintel(6-t, 4.4, 6+t, 6.2),
		// Salon and reception
		wall(20.5-t, t, 20.5+t, 3.1), wall(20.5-t, 5.3, 20.5+t, 7.3-t), lintel(20.5-t, 3.1, 20.5+t, 5.3),
		// Kitchen, buffet and infirmary
		wall(9-t, 7.3+t, 9+t, 9.4), wall(9-t, 11, 9+t, hullWide-t), lintel(9-t, 9.4, 9+t, 11),
		wall(20.5-t, 7.3+t, 20.5+t, 8.3), wall(20.5-t, 10, 20.5+t, hullWide-t), lintel(20.5-t, 8.3, 20.5+t, 10),

		// Dressing room
		item("vanity", 1.15, t, 2.95, 0.8, 0.8),
		item("coats", 3.15, t, 5.75, 0.75, 1.9),
		item("wardrobe", t, 2.6, 1.05, 3.7, 2.3),

		// Stage and salon
		item("table", 12, 1, 13.8, 2.2, 0.8),
		item("table", 16.8, 1, 18.6, 2.2, 0.8),
		item("sofa", 14, 6.25, 16, 7.15, 0.85),

		// Reception
		item("stair-side", 23.6, 1.9, 28.25, 2, 2.4), item("stair-side", 28.15, t, 28.25, 1.9, 3.2),
		item("front-counter", 22, 5.2, 26.6, 5.9, 1.1),
		item("wardrobe", 20.65, 0.4, 21.55, 1.5, 2.3),

		// Kitchen
		item("stove", 5, 7.45, 6.6, 8.15, 0.95),
		item("worktop", 3, 10.2, 5.6, 11.2, 0.9),
		item("larder", t, 11.7, 1.4, hullWide-t, 2.3),
		item("freezer", 3.4, 12.0, 5.25, hullWide-t, 0.95),
		item("dumbwaiter", 7.1, 12.45, 8.3, hullWide-t, 1.7),
		item("wardrobe", t, 8.3, 1.05, 9.4, 2.3),

		// Buffet
		item("buffet", 12.4, 10.2, 17, 11.4, 0.9),
		item("china-cabinet", 9.8, 12.2, 12.8, hullWide-t, 2.2),
		item("table", 17.6, 11.7, 19.4, 12.85, 0.8),

		// Infirmary, with the way down to the engine room behind a door
		item("stretcher", 24, 7.45, 26, 8.35, 0.75),
		item("wardrobe", 28.95, 9.2, 29.85, 10.3, 2.3),
		wall(23.35, 11.05, 28.2, 11.2), wall(28.05, 11.2, 28.2, hullWide-t),
		door("door-engine", 23.35, 11.2, 23.5, hullWide-t), lintel(23.35, 11.2, 23.5, hullWide-t),
	}, []Object{
		thing("door-engine", kindDoor, "a porta da casa de máquinas", 23.3, 1.1, 12),
		thing("fruit-salon", kindFruit, "a fruteira", 13.3, 0.8, 1.4),
		thing("fruit-buffet", kindFruit, "a fruteira", 16.4, 0.9, 10.6),
		thing("cauldron", kindSoup, "a panela", 5.44, 1.2, 8.2),

		thing("curtain", kindHide, "atrás da cortina do palco", 6.35, 1.4, 2.4),
		thing("costumes", kindHide, "entre as fantasias", 4.4, 1.3, 0.8),
		thing("counter", kindHide, "atrás do balcão da recepção", 24.4, 0.6, 5.95),
		thing("salon-table", kindHide, "embaixo da mesa do salão", 17.7, 0.5, 2.25),
		thing("buffet-table", kindHide, "embaixo do buffet", 14.7, 0.5, 10.15),
		thing("pantry", kindHide, "dentro da despensa", 0.75, 1.4, 11.65),
		thing("stretcher", kindHide, "embaixo da maca", 25, 0.4, 8.4),

		bucket(9.6, 6.8), bucket(21, 2.6), bucket(23.2, 7.8), bucket(8.5, 7.8),

		thing("closet-dressing", kindCloset, "o armário do camarim", 1.1, 1.3, 3.15),
		thing("closet-reception", kindCloset, "o armário da recepção", 21.6, 1.3, 0.95),
		thing("closet-kitchen", kindCloset, "o armário da cozinha", 1.1, 1.3, 8.85),
		thing("closet-infirmary", kindCloset, "o armário da enfermaria", 28.9, 1.3, 9.75),
	})

	boxes, objects := cabins(map[int]string{1: "closet-1", 4: "closet-4", 6: "closet-6", 7: "closet-7"}, []int{2, 3, 5, 8})
	h.story(Floor{1, "Cabines", 0, 0, shipLong, upperWide}, append(boxes,
		// Captain's cabin, with a private door to cabin 1
		wall(cabinsFrom-t, t, cabinsFrom+t, 2.6), wall(cabinsFrom-t, 4.1, cabinsFrom+t, 5.2), wall(cabinsFrom-t, 6.8, cabinsFrom+t, upperWide-t),
		lintel(cabinsFrom-t, 2.6, cabinsFrom+t, 4.1), lintel(cabinsFrom-t, 5.2, cabinsFrom+t, 6.8),
		item("hotel-bed", t, 9.2, 2.45, 10.85, 0.7),
		item("hotel-nightstand", t, 11.2, 0.7, 11.75, 0.6),
		item("table", 1, 2.2, 2.8, 3.4, 0.8),
		item("bookcase", 0.6, t, 3.4, 0.55, 2.4),
		// Hall at the stern
		wall(cabinsTo-t, t, cabinsTo+t, 5.2), wall(cabinsTo-t, 6.8, cabinsTo+t, upperWide-t), lintel(cabinsTo-t, 5.2, cabinsTo+t, 6.8),
		rail(23.5, 1.9, 28.15, 2), rail(23.5, t, 23.6, 1.9),
		item("stair-side", 23.6, 10, 28.25, 10.1, 2.4), item("stair-side", 28.15, 10.1, 28.25, upperWide-t, 3.2),
		item("sofa", 24.6, 3, 26.6, 3.9, 0.85),
		item("sideboard", 29.35, 5.5, 29.85, 6.7, 0.9),
	), append(objects,
		thing("captain-bed", kindHide, "embaixo da cama do capitão", 1.9, 0.3, 9.15),
		bucket(8, 5.5), bucket(17, 6.5), bucket(23.05, 7.6),
		thing("hall-sofa", kindHide, "atrás do sofá do corredor", 25.6, 0.6, 2.95),
	))

	h.deck(Floor{2, "Convés", 0, 0, shipLong, upperWide}, []Box{
		// The bridge, locked
		wall(2, 3, 8, 3.3), wall(2, 8.7, 8, 9), wall(2, 3.3, 2.3, 8.7), wall(7.7, 3.3, 8, 5.2), wall(7.7, 6.8, 8, 8.7),
		door("door-bridge", 7.75, 5.2, 7.95, 6.8), lintel(7.7, 5.2, 8, 6.8),
		item("console", 2.35, 3.8, 3.05, 5.2, 1), item("console", 2.35, 6.8, 3.05, 8.2, 1),

		named(poolID, item("pool", 11.4, 4.3, 16.8, 7.7, 0.4)),
		item("deck-bar", 19.2, 4.4, 21.6, 5.6, 1.15),
		item("funnel", 24, 4.8, 26.2, 7, 3.2),
		item("lifeboat", 9.8, 0.4, 13.4, 1.7, 1.6),
		item("lifeboat", 17.4, 10.3, 21, 11.6, 1.6),
		item("vest-chest", 22.2, 0.3, 23.6, 0.95, 0.8),
		item("deck-chair", 11.6, 8.6, 12.3, 10.3, 0.45), item("deck-chair", 13.1, 8.6, 13.8, 10.3, 0.45), item("deck-chair", 14.6, 8.6, 15.3, 10.3, 0.45),
		rail(23.5, 10, 28.15, 10.1), rail(23.5, 10.1, 23.6, upperWide-t),
	}, []Object{
		thing("door-bridge", kindDoor, "a porta da ponte de comando", 8.05, 1.1, 6),
		bucket(8.4, 4), bucket(23.6, 7.6), bucket(17.3, 4),
		thing("fruit-bar", kindFruit, "a fruteira", 20, 1.15, 5.2),
		thing("lifeboat-1", kindHide, "embaixo da lona do bote 1", 11.6, 1, 1.75),
		thing("lifeboat-2", kindHide, "embaixo da lona do bote 2", 19.2, 1, 10.25),
		thing("vest-chest", kindHide, "dentro do baú de coletes", 22.9, 0.7, 1),
		thing("deck-bar", kindHide, "atrás do bar do convés", 20.6, 0.6, 4.35),
	})

	h.story(Floor{-1, "Casa de máquinas", 4, 0, shipLong, hullWide}, []Box{
		// Engine room and cargo hold
		wall(17-t, t, 17+t, 3), wall(17-t, 4.8, 17+t, 9.6), wall(17-t, 11.4, 17+t, hullWide-t), lintel(17-t, 3, 17+t, 4.8), lintel(17-t, 9.6, 17+t, 11.4),
		// Cold room
		wall(23-t, t, 23+t, 1.8), wall(23-t, 3.4, 23+t, 5.2+t), lintel(23-t, 1.8, 23+t, 3.4),
		wall(23+t, 5.2-t, 26.6, 5.2+t), wall(28.2, 5.2-t, shipLong-t, 5.2+t), lintel(26.6, 5.2-t, 28.2, 5.2+t),
		item("stair-side", 23.4, 11.1, 28.05, 11.2, 2.4), item("stair-side", 23.4, 11.2, 23.5, hullWide-t, 3.2),

		item("engine", 7.6, 4.6, 12.8, 8, 2.4),
		item("shelf", 9, t, 13, 0.75, 2.2),
		item("barrels", 4.4, 11.6, 5.8, 12.7, 1.1),
		item("crate", 18.6, 6.2, 20.2, 7.8, 1.6),
		item("crate", 20.6, 9.6, 21.8, 10.8, 1.2),
		item("suitcases", 25.4, 7.4, 27.4, 8.9, 1.6),
		item("barrels", 18.2, 11.6, 19.6, 12.7, 1.1),
		item("freezer", 24.2, t, 26.05, 1, 0.95),
		item("shelf", 26.8, 0.15, 29.6, 0.75, 2.2),
	}, []Object{
		bucket(17.5, 5.4), bucket(4.6, 8), bucket(22.5, 4.4),
		thing("barrel", kindHide, "dentro do barril do porão", 18.9, 0.8, 11.55),
		thing("luggage", kindHide, "entre as malas extraviadas", 26.4, 0.8, 8.95),
		thing("cold-room", kindHide, "dentro do freezer do frigorífico", 25.1, 0.7, 1.05),
		thing("engine-barrel", kindHide, "dentro do barril da graxa", 5.1, 0.8, 11.55),
	})
	return h
}
