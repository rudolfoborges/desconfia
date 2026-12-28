package game

import "slices"

// The first plot of the hospital, and the one for who is new: at midnight, one of the patients gets a discharge forever.

var dischargePlot = Plot{
	ID:   "discharge",
	Name: "Alta à meia-noite",
	Puzzles: []Puzzle{
		{ID: puzzleRam, Label: "Maca", Clues: "batidas",
			Goal: "A porta do subsolo emperrou. Alguém deita na maca, outro empurra correndo, e o resto tira as tralhas do caminho."},
		{ID: puzzleScrawl, Label: "Receita", Clues: "remédios",
			Goal: "A receita está pintada em pedaços pelo primeiro andar. Achem de onde ela faz sentido, e outra pessoa pega o remédio na farmácia."},
		{ID: puzzleShelves, Label: "Arquivo", Clues: "fichas", Needs: []string{puzzleRam},
			Goal: "Só cabe um corredor aberto no arquivo morto. Quem está na manivela sabe os nomes e abre caminho para quem procura."},
		{ID: puzzleSurgery, Label: "Cirurgia", Clues: "objetos", Needs: []string{puzzleScrawl, puzzleShelves},
			Goal: "O boneco de treino engoliu o que não devia. Um opera, os outros seguram a luz, e ninguém pode rir."},
	},
	doors: map[string][]string{
		"door-basement": {puzzleRam},
		"door-upper":    {puzzleScrawl},
	},
	cleared: slices.Concat(shelvesAway(aisleFirst), airlockAway(), nightDoorsAway(), pillarsAway()),
	Questions: []Question{
		{ID: "quem", Label: "Quem", Options: []string{"o cirurgião", "a enfermeira-chefe", "o anestesista", "a recepcionista", "o estagiário", "o paciente do quarto 3"}},
		{ID: "onde", Label: "Onde", Options: []string{"na recepção", "na farmácia", "no refeitório", "na enfermaria", "na lavanderia", "no arquivo morto"}},
		{ID: "como", Label: "Como", Options: []string{"com uma maca sem freio", "com um termômetro gigante", "com gesso no corpo inteiro", "com gelatina vencida", "com chá de espera", "com letra ilegível"}},
	},
	Clues: []Clue{
		{ID: "wristband", Label: "Pulseira", Puzzle: puzzleRam, Question: "quem", clears: true,
			text: "Escrito na pulseira: \"já tiveram alta %s.\n\nSobraram os que pagaram adiantado\"."},
		{ID: "ticket-7", Label: "Senha 7", Puzzle: puzzleRam, Question: "onde",
			text: "No verso da senha: \"seu atendimento será em um destes lugares: %s.\n\nTempo de espera: 32 anos\"."},
		{ID: "prescription", Label: "Receita", Puzzle: puzzleScrawl, Question: "como", clears: true,
			text: "Dá para ler só o fim: \"suspender %s.\n\nO paciente reclamou, e com razão\"."},
		{ID: "chart", Label: "Prontuário", Puzzle: puzzleScrawl, Question: "quem",
			text: "No prontuário: \"só um destes tem hora marcada para a meia-noite: %s.\n\nTrazer a carteirinha\"."},
		{ID: "tag", Label: "Etiqueta", Puzzle: puzzleShelves, Question: "onde", clears: true,
			text: "Colada em uma pasta: \"não vai ser %s.\n\nLá acabou o papel-toalha\"."},
		{ID: "xray", Label: "Radiografia", Puzzle: puzzleShelves, Question: "como",
			text: "Rabiscado no canto da chapa: \"o tratamento é um destes: %s.\n\nO convênio não cobre\"."},
	},
	Letter:  "caldeirao",
	mystery: dischargeMystery,
	Objects: slices.Clone([]Object{
		place(0, kindRam, kindRam, "a maca", ramStart, 0.7, ramLane),
		place(0, kindBottles, kindBottles, "a prateleira de remédios", 18.4, 1.4, 2.25),
		place(-1, kindCrank, kindCrank, "a manivela das estantes", 14.9, 1.2, 7.8),
		place(2, kindDummy, kindDummy, "o boneco de treino", 20.2, 1.05, 3.9),
		place(2, "surgery-lamp-0", kindSurgeryLamp, "o foco da cabeça", 18.5, 1.6, 4.6),
		place(2, "surgery-lamp-1", kindSurgeryLamp, "o foco da barriga", 20.2, 1.6, 5.2),
		place(2, "surgery-lamp-2", kindSurgeryLamp, "o foco dos pés", 21.8, 1.6, 4.2),

		place(0, "wristband", kindClue, "a pulseira", 13.3, 0.86, 2.3),
		place(0, "ticket-7", kindClue, "a senha", 7.6, 0.05, 12.6),
		place(1, "prescription", kindClue, "a receita", 4.4, 0.86, 6.7),
		place(1, "chart", kindClue, "o prontuário", 7, 1.01, 13.2),
		place(-1, "tag", kindClue, "a etiqueta", 27.4, 0.05, 9.2),
		place(-1, "xray", kindClue, "a radiografia", 20.2, 0.91, 10.6),
	}),
}

func dischargeMystery(d *draw) {
	d.ram()
	d.scrawl()
	d.shelves()
	d.surgery()
}
