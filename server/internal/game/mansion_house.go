package game

// A planta da mansão: porão (-1), térreo (0), andar de cima (1) e sótão (2). As medidas são em metros.

const (
	halfWall = 0.15
	wallTall = 3.2
	doorTall = 2.3
	railTall = 0.95
)

// wall é um pedaço de parede; lintel é o que fica em cima de uma passagem.
func wall(x1, z1, x2, z2 float64) Box {
	return Box{Kind: kindWall, X1: x1, Z1: z1, X2: x2, Z2: z2, H: wallTall}
}

func lintel(x1, z1, x2, z2 float64) Box {
	return Box{Kind: kindWall, X1: x1, Z1: z1, X2: x2, Z2: z2, Y: doorTall, H: wallTall - doorTall}
}

// rail é o corrimão em volta do vão da escada: dá para ver por cima.
func rail(x1, z1, x2, z2 float64) Box {
	return Box{Kind: "corrimao", X1: x1, Z1: z1, X2: x2, Z2: z2, H: railTall}
}

func door(id string, x1, z1, x2, z2 float64) Box {
	return Box{Kind: kindDoor, ID: id, X1: x1, Z1: z1, X2: x2, Z2: z2, H: doorTall}
}

func item(kind string, x1, z1, x2, z2, h float64) Box {
	return Box{Kind: kind, X1: x1, Z1: z1, X2: x2, Z2: z2, H: h}
}

// shell são as quatro paredes de fora de um andar.
func shell(x1, z1, x2, z2 float64) []Box {
	const t = halfWall
	return []Box{
		wall(x1-t, z1-t, x2+t, z1+t), wall(x1-t, z2-t, x2+t, z2+t),
		wall(x1-t, z1+t, x1+t, z2-t), wall(x2-t, z1+t, x2+t, z2-t),
	}
}

// story junta um andar à casa.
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

func mansionHouse() House {
	const t = halfWall
	h := House{Stairs: []Stair{
		{F: 0, X1: 7.3, Z1: t, X2: 11.85, Z2: 1.9, DX: 1},
		{F: 1, X1: 17.5, Z1: t, X2: 22, Z2: 1.8, DX: 1},
		{F: -1, X1: 17, Z1: 18.2, X2: 21.5, Z2: 19.85, DX: -1},
	}}

	h.story(Floor{0, "Térreo", 0, 0, 24, 20}, []Box{
		// Entre hall e biblioteca, com passagem
		wall(12-t, t, 12+t, 4.2), wall(12-t, 5.8, 12+t, 10+t), lintel(12-t, 4.2, 12+t, 5.8),
		// Entre os cômodos e o corredor
		wall(t, 10-t, 5, 10+t), wall(7, 10-t, 12-t, 10+t), wall(12+t, 10-t, 17, 10+t), wall(19, 10-t, 24-t, 10+t),
		lintel(5, 10-t, 7, 10+t), lintel(17, 10-t, 19, 10+t),
		// Entre o corredor, a sala de jantar e a cozinha
		wall(t, 13-t, 3, 13+t), wall(5, 13-t, 14, 13+t), wall(16, 13-t, 24-t, 13+t),
		lintel(3, 13-t, 5, 13+t), lintel(14, 13-t, 16, 13+t),
		// Entre a sala de jantar e a cozinha
		wall(11-t, 13+t, 11+t, 15.6), wall(11-t, 17.2, 11+t, 20-t), lintel(11-t, 15.6, 11+t, 17.2),

		// Hall
		item("lado-escada", 7.3, 1.9, 11.85, 2, 2.4),
		item("relogio", 4.6, t, 5.6, 0.7, 2.7),
		item("mesa", 3.6, 4.2, 5.4, 5.4, 0.8),
		item("sofa", 8.6, 7.8, 10.6, 8.7, 0.85),
		item("lareira", t, 5.2, 0.7, 6.8, 2),
		item("alavanca", t, 8.3, 0.4, 8.7, 1.4),
		item("armario", 10.95, 6.4, 11.85, 7.5, 2.3),

		// Biblioteca
		item("estante", 13, t, 23.4, 0.6, 2.6),
		item("estante", 15, 3, 18, 3.5, 2.2),
		item("estante", 15, 6.2, 17.4, 6.7, 2.2),
		item("mesa", 20.6, 6.2, 22.4, 7.2, 0.8),
		item("poltrona", 21.4, 3.2, 22.3, 4.1, 1),
		item("cofre", 23.15, 4.8, 23.85, 5.6, 1.1),
		item("armario", 12.15, 7.4, 13.05, 8.5, 2.3),

		// Corredor
		item("aparador", 9, t+10, 10.2, 10.65, 0.9),
		item("aparador", 13.8, t+10, 15, 10.65, 0.9),
		item("armario", 11.45, 11.95, 12.55, 12.85, 2.3),
		item("bau", 20.8, 12.15, 22, 12.85, 0.7),

		// Sala de jantar
		item("mesa-jantar", 3.2, 15.6, 7.8, 17.2, 0.8),
		item("cristaleira", 4.5, 19.2, 7.5, 19.85, 2.2),
		item("piano", 8.6, 18.6, 10.6, 19.85, 1.1),
		item("armario", t, 15.4, 1.05, 16.5, 2.3),

		// Cozinha
		item("fogao", 19, t+13, 20.6, 13.85, 0.95),
		item("bancada", 20.6, t+13, 23, 13.85, 0.9),
		item("bancada", 14.6, 15.6, 17.4, 16.6, 0.9),
		item("despensa", 11.15, 18.6, 12.6, 19.85, 2.3),
		item("armario", 22.95, 17, 23.85, 18.1, 2.3),

		// Descida para o porão, fechada por uma porta
		wall(16.85, 18.05, 21.65, 18.2), wall(21.5, 18.2, 21.65, 20-t),
		door("porta-porao", 16.85, 18.2, 17, 19.85), lintel(16.85, 18.2, 17, 19.85),
	}, []Object{
		thing("relogio", kindClock, "o relógio", 5.1, 1.7, 0.75),
		thing("alavanca", kindLever, "a alavanca", 0.45, 1.2, 8.5),
		thing("cofre", kindSafe, "o cofre", 23.1, 0.7, 5.2),
		thing("quadro", kindPoem, "o quadro", 14.6, 1.7, 9.8),
		thing("porta-porao", kindDoor, "a porta do porão", 16.8, 1.1, 19),

		// Pistas do crime: uma de cada lado do enigma, para cada pessoa que ajudou achar a sua
		thing("retrato", kindClue, "o retrato riscado", 6.4, 1.6, 0.18),
		thing("bilhete", kindClue, "o bilhete do mordomo", 0.18, 1.5, 9.3),
		thing("diario", kindClue, "o diário do assassino", 21.2, 0.86, 6.5),
		thing("arvore", kindClue, "a árvore genealógica", 23.82, 1.6, 6.7),

		// Para aprontar com os outros
		thing("fruteira-jantar", kindFruit, "a fruteira", 6.1, 0.8, 16.4),
		thing("fruteira-cozinha", kindFruit, "a fruteira", 17.14, 0.9, 16.1),
		thing("caldeirao", kindSoup, "o caldeirão", 19.44, 1.2, 13.9),

		thing("mesa-hall", kindHide, "embaixo da mesa do hall", 4.5, 0.5, 4.2),
		thing("cortina", kindHide, "atrás da cortina", 0.35, 1.4, 3),
		thing("sofa", kindHide, "atrás do sofá", 9.6, 0.6, 8.75),
		thing("mesa-biblioteca", kindHide, "embaixo da escrivaninha", 21.5, 0.5, 7.2),
		thing("bau", kindHide, "dentro do baú", 21.4, 0.6, 12.1),
		thing("mesa-jantar", kindHide, "embaixo da mesa de jantar", 5.5, 0.5, 15.6),
		thing("despensa", kindHide, "dentro da despensa", 11.9, 1.4, 18.55),

		thing("armario-1", kindCloset, "o armário do hall", 10.9, 1.3, 6.95),
		thing("armario-2", kindCloset, "o armário da biblioteca", 13.1, 1.3, 7.95),
		thing("armario-3", kindCloset, "o armário do corredor", 12, 1.3, 11.9),
		thing("armario-4", kindCloset, "o armário da sala de jantar", 1.1, 1.3, 15.95),
		thing("armario-5", kindCloset, "o armário da cozinha", 22.9, 1.3, 17.55),
	})

	h.story(Floor{1, "Andar de cima", 0, 0, 24, 13}, []Box{
		// Entre a galeria e os quartos
		wall(t, 4-t, 3, 4+t), wall(4.6, 4-t, 9.7, 4+t), wall(11.3, 4-t, 16, 4+t), wall(17.6, 4-t, 24-t, 4+t),
		lintel(3, 4-t, 4.6, 4+t), lintel(9.7, 4-t, 11.3, 4+t), lintel(16, 4-t, 17.6, 4+t),
		wall(8-t, 4+t, 8+t, 13-t), wall(13-t, 4+t, 13+t, 13-t),
		// Vão da escada que vem do hall
		rail(7.2, 1.9, 11.85, 2), rail(7.2, t, 7.3, 1.9),
		// Subida para o sótão, fechada por uma porta
		wall(17.35, 1.8, 22.15, 1.95), wall(22, t, 22.15, 1.8),
		door("porta-sotao", 17.35, t, 17.5, 1.8), lintel(17.35, t, 17.5, 1.8),

		// Quarto da condessa
		item("cama", 0.3, 7.5, 2.6, 9.7, 0.7),
		item("criado", 0.3, 10.1, 0.9, 10.7, 0.6),
		item("penteadeira", 5.5, 12.2, 7.3, 12.85, 0.8),
		item("armario", 6.95, 5.4, 7.85, 6.5, 2.3),

		// Banheiro
		item("banheira", 10.5, 11.5, 12.7, 12.7, 0.65),
		item("pia", 8.15, 7.5, 8.7, 8.7, 0.9),
		item("vaso", 12.15, 6.5, 12.85, 7.1, 0.5),
		item("biombo", 10.4, 9.3, 12.2, 9.4, 1.8),

		// Quarto do general
		item("cama", 21.4, 7.5, 23.7, 9.7, 0.7),
		item("criado", 23.1, 10.1, 23.7, 10.7, 0.6),
		item("mesa", 16.6, 8, 18.8, 9.4, 0.8),
		item("estante", 17, 12.4, 20.5, 12.85, 2.2),
		item("armadura", 13.3, 11.7, 14.2, 12.6, 2),
		item("armario", 13.15, 5.6, 14.05, 6.7, 2.3),
	}, []Object{
		thing("porta-sotao", kindDoor, "a porta do sótão", 17.3, 1.1, 1),
		thing("fruteira-general", kindFruit, "a fruteira", 17.95, 0.8, 8.7),
		thing("cama", kindHide, "embaixo da cama", 2.65, 0.3, 8.6),
		thing("banheira", kindHide, "dentro da banheira", 11.6, 0.5, 11.45),
		thing("armadura", kindHide, "atrás da armadura", 14.25, 1.2, 12.1),
		thing("armario-6", kindCloset, "o armário da condessa", 6.9, 1.3, 5.95),
		thing("armario-7", kindCloset, "o armário do general", 14.1, 1.3, 6.15),
	})

	h.story(Floor{2, "Sótão", 8, 0, 24, 10}, []Box{
		rail(17.4, 1.8, 22, 1.9), rail(17.4, t, 17.5, 1.8),
		item("arca", 14.6, 4.4, 16.4, 5.4, 0.8),
		item("manequins", 9.4, 0.8, 11.4, 1.9, 1.8),
		item("caixas", 11.5, 7.4, 13.5, 9, 1.6),
		item("caixas", 19.5, 6.6, 21.5, 8.5, 1.7),
	}, []Object{
		thing("arca", kindChest, "a arca", 15.5, 0.8, 5.45),
		thing("manequins", kindHide, "entre os manequins", 10.4, 1.4, 1.95),
	})

	h.story(Floor{-1, "Porão", 6, 8, 24, 20}, []Box{
		item("lado-escada", 16.9, 18.1, 21.5, 18.2, 2.4), item("lado-escada", 16.9, 18.2, 17, 19.85, 3.2),
		item("disjuntor", 6.15, 11.5, 6.4, 12.7, 1.9),
		item("disjuntor", 23.6, 10, 23.85, 11.2, 1.9),
		item("adega", 8.5, 10.5, 9, 16, 2.2),
		item("adega", 11, 10.5, 11.5, 16, 2.2),
		item("adega", 13.5, 10.5, 14, 16, 2.2),
		item("caldeira", 19.5, 8.3, 21.5, 9.8, 2.4),
		item("barris", 14.8, 18.7, 16.2, 19.8, 1.1),
		item("pilar", 17, 12.5, 17.6, 13.1, wallTall),
		item("pilar", 17, 15, 17.6, 15.6, wallTall),
		item("pilar", 21, 14, 21.6, 14.6, wallTall),
	}, []Object{
		thing("quadro-adega", kindPanel, "o quadro de luz da adega", 6.45, 1.4, 12.1),
		thing("quadro-caldeira", kindPanel, "o quadro de luz da caldeira", 23.55, 1.4, 10.6),
		thing("planta", kindClue, "a planta rasgada", 23.82, 1.5, 12.3),
		thing("caixa", kindClue, "a caixa de ferramentas", 6.6, 0.25, 13.7),
		thing("barril", kindHide, "dentro do barril", 15.5, 0.8, 18.65),
	})
	return h
}
