package game

// A noite do karaokê: the show must go on, and one of the guests will not get to the chorus.

var karaokePlot = Plot{
	ID:   "karaoke",
	Name: "A noite do karaokê",
	Puzzles: []Puzzle{
		{ID: puzzleStatue, Label: "Estátua", Clues: "microfones",
			Goal: "A diva ensaia no palco, de costas para o salão. Saiam da linha do fundo e peguem o microfone dela. Quando ela parar de cantar, ninguém se mexe."},
		{ID: puzzleGlasses, Label: "Torre de taças", Clues: "taças",
			Goal: "Uma taça balança em cima da torre do buffet. Soltem na hora certa, uma pessoa de cada vez. Se a torre entortar, a próxima endireita pelo outro lado."},
		{ID: puzzleMirrors, Label: "Espelhos", Needs: []string{puzzleStatue},
			Goal: "Só sobrou a luz da casa de máquinas. Segurem as bandejas de prata e virem o corpo: a luz sai para onde cada um olha. Ela precisa chegar ao alçapão do palco."},
		{ID: puzzleKaraoke, Label: "Karaokê", Needs: []string{puzzleGlasses, puzzleMirrors},
			Goal: "A letra só aparece na ponte de comando. Quem está lá dita a palavra que falta, e quem está no palco canta. Plateia no salão perdoa mais erros."},
	},
	doors: map[string][]string{
		"door-engine": {puzzleStatue},
		"door-bridge": {puzzleGlasses},
	},
	Questions: []Question{
		{ID: "quem", Label: "Quem", Options: []string{"a diva", "o DJ", "o apresentador", "a jurada", "o cunhado afinado", "o tio do violão"}},
		{ID: "onde", Label: "Onde", Options: []string{"no palco", "no camarim", "no bar", "na cozinha", "na cabine 3", "na piscina"}},
		{ID: "como", Label: "Como", Options: []string{"com um agudo fatal", "com um microfone em curto", "com um globo espelhado", "com confete demais", "com um refrão grudento", "com um salto quinze"}},
	},
	Clues: []Clue{
		{ID: "fan", Label: "Leque da diva", Puzzle: puzzleStatue, Question: "quem", clears: true,
			text: "Escrito no leque: \"estavam comigo na maquiagem, e ninguém saiu bonito: %s.\n\nPodem riscar da lista\"."},
		{ID: "setlist", Label: "Roteiro do show", Puzzle: puzzleStatue, Question: "onde",
			text: "No fim do roteiro: \"surpresa da noite em um destes lugares: %s.\n\nAvisar a vítima? Não. É surpresa\"."},
		{ID: "coaster", Label: "Porta-copos", Puzzle: puzzleGlasses, Question: "quem",
			text: "Rabiscado no porta-copos: \"só um destes pediu para cantar por último: %s.\n\nDisse que não ia ter bis\"."},
		{ID: "tab", Label: "Comanda", Puzzle: puzzleGlasses, Question: "como",
			text: "Anotado na comanda: \"uma água, dois pastéis e um plano destes: %s.\n\nNão incluir os 10%%\"."},
		{ID: "cable", Label: "Etiqueta do fio", Puzzle: puzzleMirrors, Question: "como", clears: true,
			text: "Presa no fio queimado: \"não vai dar para usar: %s.\n\nTentei. O cabelo volta em dois meses\"."},
		{ID: "confetti", Label: "Saco de confete", Puzzle: puzzleMirrors, Question: "onde", clears: true,
			text: "Carimbado no saco: \"não levar para estes lugares: %s.\n\nEntope o ralo, e tem gente olhando\"."},
	},
	Letter:  "caldeirao",
	slots:   traySlots,
	mystery: karaokeMystery,
	Objects: []Object{
		place(0, kindDiva, kindDiva, "a diva", 8.5, 1.2, 4.1),
		place(0, kindTower, kindTower, "a torre de taças", 18, 0.8, 12.25),
		place(-1, kindLamp, kindLamp, "o refletor", 16.4, 1.2, 12.2),
		place(-1, kindHatch, kindHatch, "o alçapão do palco", 7.8, 0, 2.6),
		place(2, kindPrompter, kindPrompter, "a tela da letra", 3.3, 1.1, 6),
		place(0, kindKaraoke, kindKaraoke, "o karaokê", 8.7, 1.1, 0.75),

		place(0, "fan", kindClue, "o leque", 7, 0.05, 4),
		place(0, "setlist", kindClue, "o roteiro do show", 2.4, 0.86, 0.5),
		place(0, "coaster", kindClue, "o porta-copos", 17.3, 0.86, 1.5),
		place(2, "tab", kindClue, "a comanda", 20.6, 1.21, 5),
		place(-1, "cable", kindClue, "a etiqueta do fio", 13.8, 0.05, 9.4),
		place(-1, "confetti", kindClue, "o saco de confete", 21.2, 0.05, 4.4),
	},
}
