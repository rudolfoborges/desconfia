package game

import "fmt"

// The plan of the hotel in the snow: service (-1), ground floor (0) and two floors of identical bedrooms (1 and 2). In metres.

const (
	hotelWide = 26.0
	roomWide  = hotelWide / twinRooms
	roomsAt   = 4.2 // where the corridor ends and the bedrooms begin
	roomsEnd  = 10.0
)

var hotelShaft = Shaft{X1: 10, Z1: halfWall, X2: 12.4, Z2: 2.4, Needs: map[int]string{-1: "door-service"}}

// liftWell are the walls of the lift, the same on every floor, with its door facing south.
func liftWell() []Box {
	const t = halfWall
	s := hotelShaft
	return []Box{
		wall(s.X1-t, t, s.X1, s.Z2+t), wall(s.X2, t, s.X2+t, s.Z2+t),
		wall(s.X1, s.Z2, s.X1+0.3, s.Z2+t), wall(s.X2-0.3, s.Z2, s.X2, s.Z2+t),
		{Kind: kindWall, X1: s.X1 + 0.3, Z1: s.Z2, X2: s.X2 - 0.3, Z2: s.Z2 + t, Y: doorTall, H: wallTall - doorTall},
		{Kind: kindGate, X1: s.X1 + 0.3, Z1: s.Z2, X2: s.X2 - 0.3, Z2: s.Z2 + t, H: doorTall},
	}
}

// liftButtons are the button in the corridor and the panel inside the car.
func liftButtons(f int) []Object {
	s := hotelShaft
	return []Object{
		thing(fmt.Sprintf("elevator-%d", f), kindLift, "o elevador", s.X2-0.1, 1.3, s.Z2+0.24),
		thing(fmt.Sprintf("elevator-car-%d", f), kindLift, "o painel do elevador", s.X2-0.06, 1.3, 1.3),
	}
}

// hotelRoom is where a bedroom begins, from 1 to 6, and the middle of its doorway.
func hotelRoom(n int) (x, middle float64) {
	x = float64(n-1) * roomWide
	return x, x + 1.9
}

// roomFloor builds a floor of bedrooms. Both are the same, except for the closets and the places to hide.
func roomFloor(f int, closets map[int]string, beds []int) ([]Box, []Object) {
	const t = halfWall
	boxes, objects := liftWell(), liftButtons(f)
	from := t
	for n := 1; n <= twinRooms; n++ {
		x, middle := hotelRoom(n)
		boxes = append(boxes, wall(from, roomsAt-t, middle-0.75, roomsAt+t), lintel(middle-0.75, roomsAt-t, middle+0.75, roomsAt+t))
		from = middle + 0.75
		if n > 1 {
			boxes = append(boxes, wall(x-t, roomsAt+t, x+t, roomsEnd-t))
		}
		boxes = append(boxes,
			item("hotel-bed", x+2.35, 7.5, x+4, 9.8, 0.7),
			item("hotel-nightstand", x+1.7, 9.25, x+2.25, 9.8, 0.6),
			item("dresser", x+t, 7.4, x+0.65, 8.7, 0.8))
		number := 100*f + n
		objects = append(objects, thing(fmt.Sprintf("lodger-%d", number), kindGuest, fmt.Sprintf("o hóspede do %d", number), x+3, 0.9, 8.1))
		if id := closets[n]; id != "" {
			boxes = append(boxes, item("wardrobe", x+t, 5.1, x+1.05, 6.2, 2.3))
			objects = append(objects, thing(id, kindCloset, fmt.Sprintf("o armário do %d", number), x+1.1, 1.3, 5.65))
		}
	}
	boxes = append(boxes, wall(from, roomsAt-t, hotelWide-t, roomsAt+t))
	for _, n := range beds {
		x, _ := hotelRoom(n)
		objects = append(objects, thing(fmt.Sprintf("bed-%d", 100*f+n), kindHide, fmt.Sprintf("embaixo da cama do %d", 100*f+n), x+3.2, 0.3, 7.45))
	}
	return boxes, objects
}

// roomDecor is where each ornament of a bedroom goes.
func roomDecor(f, n int, decor string) Object {
	x, _ := hotelRoom(n)
	switch decor {
	case "picture":
		return slot(f, x+3.17, 1.75, roomsEnd-0.17)
	case "lampshade":
		return slot(f, x+1.97, 0.6, 9.5)
	case "toilet":
		return slot(f, x+0.4, 0.8, 7.8)
	}
	return slot(f, x+3.17, 0.7, 8.6) // the bedspread
}

func hotelHouse() House {
	const t = halfWall
	h := House{Stairs: []Stair{
		{F: 0, X1: 13.9, Z1: t, X2: 18.45, Z2: 1.9, DX: 1},
		{F: 1, X1: 3.9, Z1: t, X2: 8.45, Z2: 1.9, DX: -1},
		{F: -1, X1: 20.1, Z1: 14.2, X2: 24.65, Z2: 15.85, DX: -1},
	}}

	h.story(Floor{0, "Térreo", 0, 0, hotelWide, 16}, append(liftWell(),
		// Between the front and the back
		wall(t, 8.5-t, 5, 8.5+t), wall(7, 8.5-t, 15.5, 8.5+t), wall(17.3, 8.5-t, 22, 8.5+t), wall(23.6, 8.5-t, 26-t, 8.5+t),
		lintel(5, 8.5-t, 7, 8.5+t), lintel(15.5, 8.5-t, 17.3, 8.5+t), lintel(22, 8.5-t, 23.6, 8.5+t),
		// Between the reception and the ski room
		wall(20-t, t, 20+t, 4), wall(20-t, 5.8, 20+t, 8.5-t), lintel(20-t, 4, 20+t, 5.8),
		// Between the restaurant, the kitchen and the pantry
		wall(13-t, 8.5+t, 13+t, 11.5), wall(13-t, 13.1, 13+t, 16-t), lintel(13-t, 11.5, 13+t, 13.1),
		wall(18.6-t, 8.5+t, 18.6+t, 11.5), wall(18.6-t, 13.1, 18.6+t, 16-t), lintel(18.6-t, 11.5, 18.6+t, 13.1),

		// Reception
		item("stair-side", 13.9, 1.9, 18.55, 2, 2.4), item("stair-side", 18.45, t, 18.55, 1.9, 3.2),
		item("front-counter", 2, 2.4, 6.6, 3.1, 1.1),
		item("hotel-fireplace", 7, t, 9, 0.8, 2.2),
		item("sofa", 6.9, 5.4, 8.9, 6.3, 0.85),
		item("table", 13.6, 5, 15.4, 6.2, 0.8),
		item("trolley", 17.9, 7.3, 19.5, 8.2, 1.7),
		item("wardrobe", 18.95, 2.4, 19.85, 3.5, 2.3),

		// Ski room
		item("coats", 21, t, 23.8, 0.75, 1.9),
		item("skis", 25.4, 2.4, 25.85, 5, 2),
		item("bench", 24, 7.8, 25.8, 8.35, 0.45),
		item("wardrobe", 20.15, 6.7, 21.05, 7.8, 2.3),

		// Restaurant
		item("dining-table", 3.4, 11.4, 8, 13, 0.8),
		item("china-cabinet", 4.5, 15.2, 7.5, 15.85, 2.2),
		item("sideboard", 8.6, 8.65, 9.8, 9.15, 0.9),
		item("wardrobe", 11.95, 14.2, 12.85, 15.3, 2.3),

		// Kitchen
		item("stove", 13.4, 8.65, 15, 9.35, 0.95),
		item("worktop", 14.6, 12.9, 17.2, 13.9, 0.9),
		item("larder", 13.15, 14.7, 14.4, 15.85, 2.3),
		item("wardrobe", 17.55, 14.7, 18.45, 15.8, 2.3),

		// Pantry, with the way down to the service floor closed by a door
		item("freezer", 24, 8.65, 25.85, 9.5, 0.95),
		wall(19.95, 14.05, 24.8, 14.2), wall(24.65, 14.2, 24.8, 16-t),
		door("door-service", 19.95, 14.2, 20.1, 15.85), lintel(19.95, 14.2, 20.1, 15.85),
	), append(liftButtons(0),
		thing("door-service", kindDoor, "a porta do serviço", 19.9, 1.1, 15),
		thing("fruit-bowl-reception", kindFruit, "a fruteira", 14.9, 0.8, 5.4),
		thing("fruit-bowl-restaurant", kindFruit, "a fruteira", 6.6, 0.8, 12.2),
		thing("fruit-bowl-kitchen", kindFruit, "a fruteira", 16.8, 0.9, 13.4),
		thing("cauldron", kindSoup, "a panela", 13.84, 1.2, 9.4),

		thing("front-counter", kindHide, "atrás do balcão", 4.3, 0.6, 2.35),
		thing("drape", kindHide, "atrás da cortina", 0.35, 1.4, 4.4),
		thing("sofa", kindHide, "atrás do sofá", 7.9, 0.6, 6.35),
		thing("trolley", kindHide, "no carrinho de malas", 18.7, 1, 7.25),
		thing("reception-table", kindHide, "embaixo da mesa da recepção", 14.5, 0.5, 6.25),
		thing("coats", kindHide, "entre os casacos", 22.4, 1.3, 0.8),
		thing("restaurant-table", kindHide, "embaixo da mesa do restaurante", 5.7, 0.5, 13.05),
		thing("larder", kindHide, "dentro da despensa", 13.7, 1.4, 14.65),
		thing("freezer", kindHide, "dentro do freezer", 24.9, 0.7, 9.55),

		thing("wardrobe-1", kindCloset, "o armário da recepção", 18.9, 1.3, 2.95),
		thing("wardrobe-2", kindCloset, "o armário da sala de esqui", 21.1, 1.3, 7.25),
		thing("wardrobe-3", kindCloset, "o armário do restaurante", 11.9, 1.3, 14.75),
		thing("wardrobe-4", kindCloset, "o armário da cozinha", 17.5, 1.3, 15.25),
	))

	boxes, objects := roomFloor(1, map[int]string{1: "wardrobe-5", 4: "wardrobe-6"}, []int{2, 5})
	h.story(Floor{1, "Primeiro andar", 0, 0, hotelWide, roomsEnd}, append(boxes,
		rail(13.8, 1.9, 18.45, 2), rail(13.8, t, 13.9, 1.9),
		item("stair-side", 3.8, 1.9, 8.45, 2, 2.4), item("stair-side", 3.8, t, 3.9, 1.9, 3.2),
	), objects)
	boxes, objects = roomFloor(2, map[int]string{2: "wardrobe-7", 5: "wardrobe-8"}, []int{1, 4, 6})
	h.story(Floor{2, "Segundo andar", 0, 0, hotelWide, roomsEnd}, append(boxes,
		rail(3.9, 1.9, 8.55, 2), rail(8.45, t, 8.55, 1.9),
	), objects)

	h.story(Floor{-1, "Serviço", 6, 0, hotelWide, 16}, append(liftWell(),
		wall(6+t, 5.5-t, 8, 5.5+t), wall(9.8, 5.5-t, 26-t, 5.5+t), lintel(8, 5.5-t, 9.8, 5.5+t),
		wall(16-t, 5.5+t, 16+t, 7), wall(16-t, 8.6, 16+t, 12.3), wall(16-t, 13.9, 16+t, 16-t), lintel(16-t, 12.3, 16+t, 13.9),
		wall(16+t, 12-t, 26-t, 12+t),
		door("door-boiler", 16-t, 7, 16+t, 8.6), lintel(16-t, 7, 16+t, 8.6),
		item("stair-side", 20, 14.1, 24.65, 14.2, 2.4), item("stair-side", 20, 14.2, 20.1, 15.85, 3.2),

		// Storeroom
		item("suitcases", 14, 1, 15.8, 2.5, 1.6),
		item("suitcases", 18.4, 2.2, 20.4, 3.7, 1.6),
		item("shelf", 21.4, t, 25.4, 0.75, 2.2),
		// Laundry
		item("laundromat", 6+t, 6.4, 6.85, 11.2, 0.95),
		item("laundromat", 8.2, 15.15, 13, 15.85, 0.95),
		item("basket", 13.2, 8.3, 14.6, 9.5, 0.9),
		item("clothesline", 9.6, 10.2, 12.4, 10.4, 1.9),
		// Boiler
		item("boiler", 20, 5.8, 22, 7.3, 2.4),
		item("barrels", 24.2, 10.6, 25.6, 11.7, 1.1),
	), append(liftButtons(-1),
		thing("door-boiler", kindDoor, "a porta da caldeira", 15.8, 1.1, 7.8),
		thing("suitcases", kindHide, "entre as malas", 19.4, 0.8, 3.75),
		thing("sheets", kindHide, "atrás dos lençóis", 11, 1.4, 10.1),
		thing("basket", kindHide, "dentro do cesto de roupa", 13.9, 0.8, 9.55),
		thing("cask", kindHide, "dentro do barril", 24.9, 0.8, 10.55),
	))
	return h
}
