package game

import "fmt"

// The plan of the hospital: basement (-1), ground floor (0), wards (1) and the locked floor (2). Everything is in meters.
// A long corridor runs along x on the two middle floors, and the stairwell is behind it.

const (
	hospitalLong = 32.0
	hospitalWide = 14.0

	hallNorth = 5.4 // the corridor is between these two walls
	hallSouth = 8.0
	wellWest  = 8.5 // the stairwell, at the same place on every floor
	wellEast  = 16.5
)

const kindBed = "hospital-bed"

// row is a wall along x with doorways: each pair in gaps says where one starts and ends.
func row(z, from, to float64, gaps ...float64) []Box {
	const t = halfWall
	var out []Box
	for i := 0; i < len(gaps); i += 2 {
		out = append(out, wall(from, z-t, gaps[i], z+t), lintel(gaps[i], z-t, gaps[i+1], z+t))
		from = gaps[i+1]
	}
	return append(out, wall(from, z-t, to, z+t))
}

// column is the same along z.
func column(x, from, to float64, gaps ...float64) []Box {
	const t = halfWall
	var out []Box
	for i := 0; i < len(gaps); i += 2 {
		out = append(out, wall(x-t, from, x+t, gaps[i]), lintel(x-t, gaps[i], x+t, gaps[i+1]))
		from = gaps[i+1]
	}
	return append(out, wall(x-t, from, x+t, to))
}

// patient is somebody asleep in a bed since 1994. Number 1 to 4 are the rooms, and 5 to 8 the beds of the ward.
func patient(n int, x, z float64) Object {
	return thing(fmt.Sprintf("hospede-%d", n), kindGuest, fmt.Sprintf("a cama %d", n), x, 0.8, z)
}

func hospitalHouse() House {
	const (
		t = halfWall
		a = t                // the inner face of the wall at zero
		e = hospitalLong - t // and of the last ones
		s = hospitalWide - t
	)
	h := House{Stairs: []Stair{
		{F: 0, X1: 10, Z1: 12, X2: 14.55, Z2: s, DX: 1},
		{F: 1, X1: 10, Z1: 10, X2: 14.55, Z2: 11.85, DX: 1},
		{F: -1, X1: 10, Z1: 10, X2: 14.55, Z2: 11.85, DX: 1},
	}}

	h.story(Floor{0, "Térreo", 0, 0, hospitalLong, hospitalWide}, boxes(
		column(wellWest, a, s, 1.4, 3, hallNorth+t, hallSouth-t, 9, 10.4),
		row(hallNorth, wellWest+t, e, 12.2, 13.7, 15.6, 17.1, 23, 24.5, 29.6, 31.1),
		row(hallSouth, wellWest+t, e, 10.6, 13.4, 17.4, 18.9, 23.4, 24.9, 26.6, 28.2),
		column(15, a, hallNorth-t, 3.4, 4.9),
		column(22, a, hallNorth-t, 2.6, 4.1),
		// These two doorways and the basement door are in a straight line, for the gurney of ram.go.
		column(wellEast, hallSouth+t, s, 10.2, 11.7),
		column(26, hallSouth+t, s, 10.2, 11.7),
		[]Box{
			// The way down, walled in behind its door, and the side of the way up
			wall(9.85, 9.85, 14.7, 10), wall(9.85, 10, 10, 12),
			door("door-basement", 14.55, 10, 14.7, 11.85), lintel(14.55, 10, 14.7, 11.85),
			item("lado-escada", 10, 11.85, 14.7, 12, 2.4), item("lado-escada", 14.55, 12, 14.7, s, 3.2),

			// Waiting room
			item("reception-desk", 2.2, 1.5, 6.4, 2.2, 1.1),
			item("waiting-seats", 1.4, 4.4, 5.6, 5, 0.85),
			item("waiting-seats", 1.4, 6.4, 5.6, 7, 0.85),
			item("waiting-seats", a, 10.2, 0.75, 13, 0.85),
			item("water-cooler", a, 3.2, 0.6, 3.65, 1.3),

			// Triage
			item("triage-bed", 9.6, a, 11.6, 1.15, 0.75),
			item("triage-desk", 12.3, 1.9, 14, 2.7, 0.8),
			item("armario", wellWest+t, 3.6, 9.55, 4.7, 2.3),
			item("scale", 14.25, a, 14.85, 0.75, 1.4),

			// Pharmacy
			item("medicine-shelf", 16.4, 1.7, 20.3, 2.2, 2.2),
			item("pharmacy-counter", 17.2, 3.7, 20.6, 4.3, 1.05),
			item("armario", 20.95, 0.35, 21.85, 1.45, 2.3),

			// X-ray
			item("scanner-bed", 24, 1.9, 26.4, 2.7, 0.8),
			item("scanner", 26.4, 1.05, 27.4, 3.55, 2.2),
			item("lead-screen", 29.6, a, 29.75, 2.6, 2.1),
			item("console", 31.1, 0.6, e, 2, 1),
			item("armario", 22.15, 0.35, 23.05, 1.45, 2.3),

			// Corridor
			item("gurney", 18.3, 7.05, 20.3, 7.8, 0.8),
			item("wheelchair", 26.2, 5.6, 26.95, 6.35, 0.95),

			// Canteen
			item("canteen-table", 19.2, 8.7, 21, 9.5, 0.78),
			item("canteen-table", 21.3, 8.7, 23.1, 9.5, 0.78),
			item("buffet-counter", 18, 13.05, 22.8, s, 0.95),
			item("fogao", 24.2, 13.1, 25.8, s, 0.95),
			item("coffee-machine", 25.2, 8.4, 25.85, 9.1, 1.8),
			item("armario", wellEast+t, 12, 17.55, 13.1, 2.3),

			// Ambulance bay
			item("ambulance", 29.2, 9, 31.4, 13.4, 2.3),
			item("armario", 26.15, 12.55, 27.05, 13.65, 2.3),
		}), []Object{
		thing("door-basement", kindDoor, "a porta do subsolo", 14.8, 1.1, 10.9),
		thing("fruit-canteen", kindFruit, "a fruteira", 21.7, 0.78, 9.1),
		thing("fruit-reception", kindFruit, "a fruteira", 6, 1.1, 1.85),
		thing("caldeirao", kindSoup, "a panela", 24.64, 1.2, 13.05),

		thing("desk", kindHide, "embaixo do balcão da recepção", 4.3, 0.6, 2.25),
		thing("skeleton-seat", kindHide, "a cadeira vaga entre os esqueletos", 3.5, 0.9, 7.05),
		thing("triage-curtain", kindHide, "atrás da cortina da triagem", 10.6, 0.8, 1.2),
		thing("pharmacy-counter", kindHide, "atrás do balcão da farmácia", 18.9, 0.6, 3.65),
		thing("scanner", kindHide, "dentro do tubo do tomógrafo", 26.35, 1, 2.75),
		thing("gurney", kindHide, "embaixo do lençol da maca", 19.3, 0.4, 7),
		thing("canteen-table", kindHide, "embaixo da mesa do refeitório", 20.1, 0.5, 9.55),
		thing("ambulance", kindHide, "dentro da ambulância", 29.15, 1, 11.48),

		thing("closet-triage", kindCloset, "o armário da triagem", 9.6, 1.3, 4.15),
		thing("closet-pharmacy", kindCloset, "o armário da farmácia", 20.9, 1.3, 0.9),
		thing("closet-xray", kindCloset, "o armário do raio X", 23.1, 1.3, 0.9),
		thing("closet-canteen", kindCloset, "o armário do refeitório", 17.6, 1.3, 12.55),
		thing("closet-broom", kindCloset, "o armário de vassouras", 27.1, 1.3, 13.1),
	})

	h.story(Floor{1, "Enfermaria", 0, 0, hospitalLong, hospitalWide}, boxes(
		column(wellWest, a, s, 1.8, 3.3, hallNorth+t, hallSouth-t, 8.4, 9.8),
		row(hallNorth, wellWest+t, e, 10.2, 11.7, 15.6, 17.1, 21.4, 22.9, 28, 29.5),
		row(hallSouth, wellWest+t, e, 10.6, 13.4, 18, 19.6, 23.4, 25, 27.6, 30.2),
		column(14.1, a, hallNorth-t, 3.4, 4.9),
		column(19.7, a, hallNorth-t, 0.7, 2.2),
		column(25.3, a, hallNorth-t, 3.4, 4.9),
		column(wellEast, hallSouth+t, s, 8.6, 10),
		column(26.5, hallSouth+t, s, 9.8, 11.4),
		[]Box{
			// The way up to the locked floor, and the hole of the way down
			wall(9.85, 9.85, 14.7, 10), wall(14.55, 10, 14.7, 12), wall(9.85, 11.85, 14.55, 12),
			door("door-upper", 9.85, 10, 10, 11.85), lintel(9.85, 10, 10, 11.85),
			rail(9.9, 12, 10, s),

			// The ward
			item(kindBed, a, 1, 2.2, 1.95, 0.7), item(kindBed, a, 3.7, 2.2, 4.65, 0.7),
			item(kindBed, a, 9.2, 2.2, 10.15, 0.7), item(kindBed, a, 11.9, 2.2, 12.85, 0.7),
			item("ward-screen", a, 2.75, 2.3, 2.85, 1.9), item("ward-screen", a, 11, 2.3, 11.1, 1.9),
			item("nurse-desk", 4, 6.3, 5.6, 7.1, 0.8),
			item("armario", 3.2, a, 4.3, 1.05, 2.3),
			item("medicine-cart", 6.6, 12.9, 7.6, 13.5, 0.95),

			// Rooms 1 to 4
			item(kindBed, 10.4, a, 11.35, 2.2, 0.7), item("bedside", 12.4, a, 13, 0.75, 0.6),
			item(kindBed, 15.3, a, 16.25, 2.2, 0.7), item("armario", 17.4, a, 18.5, 1.05, 2.3),
			item(kindBed, 21.6, a, 22.55, 2.2, 0.7), item("bedside", 23.6, a, 24.2, 0.75, 0.6),
			item(kindBed, 26.9, a, 27.85, 2.2, 0.7), item("armario", 29.6, a, 30.7, 1.05, 2.3),
			item("sofa", 29, 4.35, 31, 5.2, 0.85),

			// Physiotherapy
			item("parallel-bars", 19, 12.4, 22, 13.3, 1),
			item("massage-table", 23.4, 12.7, 25.4, 13.5, 0.75),
			item("treadmill", 17.2, 10.8, 18, 12.4, 1.2),
			item("ball-basket", 25.35, 8.2, 26.35, 9.2, 1),
			item("armario", wellEast+t, 12.7, 17.55, 13.8, 2.3),

			// The lift that has not gone up since 1994, and the laundry chute
			item("dead-lift", 31.3, 9.2, e, 11.2, 2.5),
			item("laundry-chute", 28, 13.35, 29, s, 1.7),
			item("gurney", 27.2, 12, 29.2, 12.75, 0.8),
		}), []Object{
		thing("door-upper", kindDoor, "a porta da ala fechada", 9.75, 1.1, 10.9),
		patient(1, 10.9, 2.25), patient(2, 15.8, 2.25), patient(3, 22.1, 2.25), patient(4, 27.4, 2.25),
		patient(5, 2.25, 1.5), patient(6, 2.25, 4.2), patient(7, 2.25, 9.7), patient(8, 2.25, 12.4),

		thing("bed-1", kindHide, "embaixo da cama 1", 11.4, 0.3, 1.4),
		thing("bed-3", kindHide, "embaixo da cama 3", 22.6, 0.3, 1.4),
		thing("bed-6", kindHide, "embaixo da cama 6", 1.4, 0.3, 4.7),
		thing("bed-8", kindHide, "embaixo da cama 8", 1.4, 0.3, 12.9),
		thing("room-sofa", kindHide, "embaixo do sofá do quarto 4", 30, 0.3, 4.3),
		thing("ball-basket", kindHide, "dentro do cesto de bolas", 25.85, 0.7, 9.25),
		thing("massage-table", kindHide, "embaixo da mesa de massagem", 24.4, 0.4, 12.65),
		thing("lift-gurney", kindHide, "embaixo da maca do elevador", 28.2, 0.4, 11.95),

		thing("closet-ward", kindCloset, "o armário da enfermaria", 3.75, 1.3, 1.1),
		thing("closet-2", kindCloset, "o armário do quarto 2", 17.95, 1.3, 1.1),
		thing("closet-4", kindCloset, "o armário do quarto 4", 30.15, 1.3, 1.1),
		thing("closet-physio", kindCloset, "o armário da fisioterapia", 17.6, 1.3, 13.25),
	})

	h.story(Floor{2, "Ala fechada", 4, 0, hospitalLong, hospitalWide}, boxes(
		row(hallSouth, 4+t, e, 6, 7.5, 14.4, 15.9, 20, 22, 28.5, 30),
		column(14, a, hallSouth-t, 3, 4.5),
		column(26, a, hallSouth-t, 3, 4.5),
		column(wellEast, hallSouth+t, s, 8.4, 9.8),
		[]Box{
			rail(9.9, 9.9, 14.55, 10), rail(9.9, 11.85, 14.55, 11.95), rail(9.9, 10, 10, 11.85),

			// The director, who never left a meeting
			item("director-desk", 7.4, 3.6, 10, 4.7, 0.8),
			item("estante", 5, a, 9, 0.6, 2.4),
			item("sofa", 10.6, 0.6, 12.6, 1.5, 0.85),

			// Operating room
			item("operating-table", 19.2, 3.4, 21.2, 4.4, 0.95),
			item("instrument-cart", 22.2, 4.7, 23, 5.3, 0.9),
			item("anesthesia", 17.5, 2.4, 18.3, 3.2, 1.4),
			item("medicine-shelf", 15, a, 18.4, 0.65, 2.2),

			// Scrub room
			item("scrub-sink", 27, a, 29.8, 0.75, 0.95),
			item("autoclave", 30.8, 1.2, e, 2.8, 1.8),
			item("laundry-basket", 26.4, 5.9, 27.5, 7, 1),

			// Where the students watched
			item("gallery-bench", 19, 11.4, 25, 12, 0.85),
			item("dead-lift", 31.3, 9.2, e, 11.2, 2.5),
			item("aparador", 4.8, 13.35, 6.4, s, 0.9),
		}, airlockBoxes(), pillarBoxes()), []Object{
		thing("director-desk", kindHide, "embaixo da mesa do diretor", 8.7, 0.5, 3.55),
		thing("director-sofa", kindHide, "atrás do sofá da diretoria", 11.6, 0.6, 0.55),
		thing("operating-table", kindHide, "embaixo da mesa de cirurgia", 20.2, 0.5, 4.45),
		thing("aprons", kindHide, "dentro do cesto de aventais", 27.55, 0.8, 6.45),
		thing("gallery-bench", kindHide, "atrás do banco dos alunos", 22, 0.6, 12.05),
	})

	h.story(Floor{-1, "Subsolo", 4, 0, hospitalLong, hospitalWide}, boxes(
		row(hallSouth, 4+t, e, 5.4, 6.9, 12, 14, 19.4, 20.9, 28, 29.5),
		column(18, a, hallSouth-t, 6.2, 7.7),
		column(wellWest, hallSouth+t, s, 12.2, 13.7),
		column(wellEast, hallSouth+t, s, 8.5, 9.9),
		column(25.5, hallSouth+t, s, 11.5, 13),
		[]Box{
			item("lado-escada", 10, 9.9, 14.65, 10, 2.4), item("lado-escada", 10, 11.85, 14.65, 11.95, 2.4), item("lado-escada", 14.55, 10, 14.65, 11.85, 3.2),

			// The dead archive. The shelves in the middle run on tracks, and only one aisle is open at a time: see shelves.go.
			item("archive-shelf", 4+t, 1.5, 4.75, 6, 2.3), item("archive-shelf", 15.4, 1.9, 16, 5.6, 2.3),
			item("archive-crate", 16.5, 0.3, 17.6, 1.4, 1),

			// The generator
			item("generator", 22, 2.4, 26.4, 4.8, 2),
			item("barris", 30.2, 0.4, 31.6, 1.5, 1.1),
			item("prateleira", 19, a, 23, 0.75, 2.2),

			// Broken wheelchairs
			item("wheelchair-pile", 4.15, 11, 5.7, 12.9, 1.3),

			// Laundry
			item("washers", 18, 13.05, 22.4, s, 1),
			item("laundry-basket", 23.2, 9, 24.4, 10.1, 1),
			item("ironing-table", 19, 10.2, 21.4, 11.1, 0.85),

			// Cold room
			item("cold-drawers", 31.05, 8.9, e, 13.2, 2.1),
			item("gurney", 27, 10.2, 29, 10.95, 0.8),
		}, trackShelves(), nightDoorBoxes()), []Object{
		thing("archive-crate", kindHide, "dentro da caixa de 1987", 17.05, 0.8, 1.45),
		thing("barrel", kindHide, "dentro do barril do gerador", 30.9, 0.8, 1.55),
		thing("wheelchairs", kindHide, "atrás das cadeiras de rodas quebradas", 5.75, 0.7, 12),
		thing("laundry-basket", kindHide, "dentro do cesto de lençóis", 23.8, 0.8, 10.15),
		thing("cold-drawer", kindHide, "dentro da gaveta gelada", 31, 1, 10.28),
	})
	return h
}

// boxes puts the pieces of a floor together.
func boxes(parts ...[]Box) []Box {
	var out []Box
	for _, p := range parts {
		out = append(out, p...)
	}
	return out
}
