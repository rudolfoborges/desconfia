package game

import "fmt"

// A planta do hotel na neve: serviço (-1), térreo (0) e dois andares de quartos iguais (1 e 2). As medidas são em metros.

const (
	hotelWide = 26.0
	roomWide  = hotelWide / twinRooms
	roomsAt   = 4.2 // onde o corredor acaba e os quartos começam
	roomsEnd  = 10.0
)

var hotelShaft = Shaft{X1: 10, Z1: halfWall, X2: 12.4, Z2: 2.4, Needs: map[int]string{-1: "porta-servico"}}

// liftWell são as paredes do elevador, iguais em todos os andares, com a porta virada para o sul.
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

// liftButtons são o botão do corredor e o painel de dentro da cabine.
func liftButtons(f int) []Object {
	s := hotelShaft
	return []Object{
		thing(fmt.Sprintf("elevador-%d", f), kindLift, "o elevador", s.X2-0.1, 1.3, s.Z2+0.24),
		thing(fmt.Sprintf("cabine-%d", f), kindLift, "o painel do elevador", s.X2-0.06, 1.3, 1.3),
	}
}

// hotelRoom diz onde começa um quarto, de 1 a 6, e o meio da passagem dele.
func hotelRoom(n int) (x, middle float64) {
	x = float64(n-1) * roomWide
	return x, x + 1.9
}

// roomFloor monta um andar de quartos. Os dois são iguais, tirando os armários e o que dá para se esconder.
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
			item("cama-hotel", x+2.35, 7.5, x+4, 9.8, 0.7),
			item("criado-hotel", x+1.7, 9.25, x+2.25, 9.8, 0.6),
			item("comoda", x+t, 7.4, x+0.65, 8.7, 0.8))
		number := 100*f + n
		objects = append(objects, thing(fmt.Sprintf("hospede-%d", number), kindGuest, fmt.Sprintf("o hóspede do %d", number), x+3, 0.9, 8.1))
		if id := closets[n]; id != "" {
			boxes = append(boxes, item("armario", x+t, 5.1, x+1.05, 6.2, 2.3))
			objects = append(objects, thing(id, kindCloset, fmt.Sprintf("o armário do %d", number), x+1.1, 1.3, 5.65))
		}
	}
	boxes = append(boxes, wall(from, roomsAt-t, hotelWide-t, roomsAt+t))
	for _, n := range beds {
		x, _ := hotelRoom(n)
		objects = append(objects, thing(fmt.Sprintf("cama-%d", 100*f+n), kindHide, fmt.Sprintf("embaixo da cama do %d", 100*f+n), x+3.2, 0.3, 7.45))
	}
	return boxes, objects
}

// roomDecor diz onde fica cada enfeite de um quarto.
func roomDecor(f, n int, decor string) Object {
	x, _ := hotelRoom(n)
	switch decor {
	case "quadro":
		return slot(f, x+3.17, 1.75, roomsEnd-0.17)
	case "abajur":
		return slot(f, x+1.97, 0.6, 9.5)
	case "vaso":
		return slot(f, x+0.4, 0.8, 7.8)
	}
	return slot(f, x+3.17, 0.7, 8.6) // a colcha
}

func hotelHouse() House {
	const t = halfWall
	h := House{Stairs: []Stair{
		{F: 0, X1: 13.9, Z1: t, X2: 18.45, Z2: 1.9, DX: 1},
		{F: 1, X1: 3.9, Z1: t, X2: 8.45, Z2: 1.9, DX: -1},
		{F: -1, X1: 20.1, Z1: 14.2, X2: 24.65, Z2: 15.85, DX: -1},
	}}

	h.story(Floor{0, "Térreo", 0, 0, hotelWide, 16}, append(liftWell(),
		// Entre a frente e os fundos
		wall(t, 8.5-t, 5, 8.5+t), wall(7, 8.5-t, 15.5, 8.5+t), wall(17.3, 8.5-t, 22, 8.5+t), wall(23.6, 8.5-t, 26-t, 8.5+t),
		lintel(5, 8.5-t, 7, 8.5+t), lintel(15.5, 8.5-t, 17.3, 8.5+t), lintel(22, 8.5-t, 23.6, 8.5+t),
		// Entre a recepção e a sala de esqui
		wall(20-t, t, 20+t, 4), wall(20-t, 5.8, 20+t, 8.5-t), lintel(20-t, 4, 20+t, 5.8),
		// Entre o restaurante, a cozinha e a copa
		wall(13-t, 8.5+t, 13+t, 11.5), wall(13-t, 13.1, 13+t, 16-t), lintel(13-t, 11.5, 13+t, 13.1),
		wall(18.6-t, 8.5+t, 18.6+t, 11.5), wall(18.6-t, 13.1, 18.6+t, 16-t), lintel(18.6-t, 11.5, 18.6+t, 13.1),

		// Recepção
		item("lado-escada", 13.9, 1.9, 18.55, 2, 2.4), item("lado-escada", 18.45, t, 18.55, 1.9, 3.2),
		item("balcao", 2, 2.4, 6.6, 3.1, 1.1),
		item("lareira-hotel", 7, t, 9, 0.8, 2.2),
		item("sofa", 6.9, 5.4, 8.9, 6.3, 0.85),
		item("mesa", 13.6, 5, 15.4, 6.2, 0.8),
		item("carrinho", 17.9, 7.3, 19.5, 8.2, 1.7),
		item("armario", 18.95, 2.4, 19.85, 3.5, 2.3),

		// Sala de esqui
		item("casacos", 21, t, 23.8, 0.75, 1.9),
		item("esquis", 25.4, 2.4, 25.85, 5, 2),
		item("banco", 24, 7.8, 25.8, 8.35, 0.45),
		item("armario", 20.15, 6.7, 21.05, 7.8, 2.3),

		// Restaurante
		item("mesa-jantar", 3.4, 11.4, 8, 13, 0.8),
		item("cristaleira", 4.5, 15.2, 7.5, 15.85, 2.2),
		item("aparador", 8.6, 8.65, 9.8, 9.15, 0.9),
		item("armario", 11.95, 14.2, 12.85, 15.3, 2.3),

		// Cozinha
		item("fogao", 13.4, 8.65, 15, 9.35, 0.95),
		item("bancada", 14.6, 12.9, 17.2, 13.9, 0.9),
		item("despensa", 13.15, 14.7, 14.4, 15.85, 2.3),
		item("armario", 17.55, 14.7, 18.45, 15.8, 2.3),

		// Copa, com a descida para o serviço fechada por uma porta
		item("freezer", 24, 8.65, 25.85, 9.5, 0.95),
		wall(19.95, 14.05, 24.8, 14.2), wall(24.65, 14.2, 24.8, 16-t),
		door("porta-servico", 19.95, 14.2, 20.1, 15.85), lintel(19.95, 14.2, 20.1, 15.85),
	), append(liftButtons(0),
		thing("porta-servico", kindDoor, "a porta do serviço", 19.9, 1.1, 15),
		thing("fruteira-recepcao", kindFruit, "a fruteira", 14.9, 0.8, 5.4),
		thing("fruteira-restaurante", kindFruit, "a fruteira", 6.6, 0.8, 12.2),
		thing("fruteira-cozinha", kindFruit, "a fruteira", 16.8, 0.9, 13.4),
		thing("caldeirao", kindSoup, "a panela", 13.84, 1.2, 9.4),

		thing("balcao", kindHide, "atrás do balcão", 4.3, 0.6, 2.35),
		thing("cortina", kindHide, "atrás da cortina", 0.35, 1.4, 4.4),
		thing("sofa", kindHide, "atrás do sofá", 7.9, 0.6, 6.35),
		thing("carrinho", kindHide, "no carrinho de malas", 18.7, 1, 7.25),
		thing("mesa-recepcao", kindHide, "embaixo da mesa da recepção", 14.5, 0.5, 6.25),
		thing("casacos", kindHide, "entre os casacos", 22.4, 1.3, 0.8),
		thing("mesa-restaurante", kindHide, "embaixo da mesa do restaurante", 5.7, 0.5, 13.05),
		thing("despensa", kindHide, "dentro da despensa", 13.7, 1.4, 14.65),
		thing("freezer", kindHide, "dentro do freezer", 24.9, 0.7, 9.55),

		thing("armario-1", kindCloset, "o armário da recepção", 18.9, 1.3, 2.95),
		thing("armario-2", kindCloset, "o armário da sala de esqui", 21.1, 1.3, 7.25),
		thing("armario-3", kindCloset, "o armário do restaurante", 11.9, 1.3, 14.75),
		thing("armario-4", kindCloset, "o armário da cozinha", 17.5, 1.3, 15.25),
	))

	boxes, objects := roomFloor(1, map[int]string{1: "armario-5", 4: "armario-6"}, []int{2, 5})
	h.story(Floor{1, "Primeiro andar", 0, 0, hotelWide, roomsEnd}, append(boxes,
		rail(13.8, 1.9, 18.45, 2), rail(13.8, t, 13.9, 1.9),
		item("lado-escada", 3.8, 1.9, 8.45, 2, 2.4), item("lado-escada", 3.8, t, 3.9, 1.9, 3.2),
	), objects)
	boxes, objects = roomFloor(2, map[int]string{2: "armario-7", 5: "armario-8"}, []int{1, 4, 6})
	h.story(Floor{2, "Segundo andar", 0, 0, hotelWide, roomsEnd}, append(boxes,
		rail(3.9, 1.9, 8.55, 2), rail(8.45, t, 8.55, 1.9),
	), objects)

	h.story(Floor{-1, "Serviço", 6, 0, hotelWide, 16}, append(liftWell(),
		wall(6+t, 5.5-t, 8, 5.5+t), wall(9.8, 5.5-t, 26-t, 5.5+t), lintel(8, 5.5-t, 9.8, 5.5+t),
		wall(16-t, 5.5+t, 16+t, 7), wall(16-t, 8.6, 16+t, 12.3), wall(16-t, 13.9, 16+t, 16-t), lintel(16-t, 12.3, 16+t, 13.9),
		wall(16+t, 12-t, 26-t, 12+t),
		door("porta-caldeira", 16-t, 7, 16+t, 8.6), lintel(16-t, 7, 16+t, 8.6),
		item("lado-escada", 20, 14.1, 24.65, 14.2, 2.4), item("lado-escada", 20, 14.2, 20.1, 15.85, 3.2),

		// Depósito
		item("malas", 14, 1, 15.8, 2.5, 1.6),
		item("malas", 18.4, 2.2, 20.4, 3.7, 1.6),
		item("prateleira", 21.4, t, 25.4, 0.75, 2.2),
		// Lavanderia
		item("lavadoras", 6+t, 6.4, 6.85, 11.2, 0.95),
		item("lavadoras", 8.2, 15.15, 13, 15.85, 0.95),
		item("cesto", 13.2, 8.3, 14.6, 9.5, 0.9),
		item("varal", 9.6, 10.2, 12.4, 10.4, 1.9),
		// Caldeira
		item("caldeira", 20, 5.8, 22, 7.3, 2.4),
		item("barris", 24.2, 10.6, 25.6, 11.7, 1.1),
	), append(liftButtons(-1),
		thing("porta-caldeira", kindDoor, "a porta da caldeira", 15.8, 1.1, 7.8),
		thing("malas", kindHide, "entre as malas", 19.4, 0.8, 3.75),
		thing("lencois", kindHide, "atrás dos lençóis", 11, 1.4, 10.1),
		thing("cesto", kindHide, "dentro do cesto de roupa", 13.9, 0.8, 9.55),
		thing("barril", kindHide, "dentro do barril", 24.9, 0.8, 10.55),
	))
	return h
}
