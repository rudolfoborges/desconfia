package game

import (
	"slices"
	"strings"
)

// What changes in each match of O jantar do general: guests, tune, recipe and where each find shows up.

// Gossip: on the ground floor, far from the general's bedroom.
var gossipSlots = []Object{
	slot(0, 4.5, 0.86, 4.8), slot(0, 9.6, 0.95, 10.45), slot(0, 14.4, 0.95, 10.45), slot(0, 3.9, 0.86, 16.1), slot(0, 16, 0.96, 16.1),
	slot(0, 13.8, 1.35, 0.68), slot(0, 17.4, 1.35, 0.68), slot(0, 21.0, 1.35, 0.68), slot(0, 17.2, 1.35, 2.92),
}

// Recipe pages: almost all of them upstairs, far from the kitchen.
var recipeSlots = []Object{
	slot(1, 6.1, 0.86, 12.4), slot(1, 0.6, 0.66, 10.4), slot(1, 2, 0.76, 9.1), slot(1, 23.4, 0.66, 10.4), slot(1, 18.2, 1.35, 12.32),
	slot(1, 8.45, 0.96, 7.72), slot(1, 22.6, 0.76, 9.1), slot(0, 15.8, 1.35, 6.78), slot(0, 22.3, 0.95, 13.5),
}

// Ingredients: on the floor, where people trip over them.
var cellarItemSlots = []Object{slot(-1, 10, 0, 18.6), slot(-1, 18.6, 0, 9), slot(-1, 23, 0, 14), slot(-1, 7.2, 0, 9.2)}
var atticItemSlots = []Object{slot(2, 9.2, 0, 5.2), slot(2, 13, 0, 0.9), slot(2, 23, 0, 7.4), slot(2, 17.6, 0, 7.6)}
var itemSlots = []Object{
	slot(0, 1.1, 0, 0.9), slot(0, 7.6, 0, 9.2), slot(0, 13.2, 0, 9.3), slot(0, 23, 0, 9.2), slot(0, 2.4, 0, 12.3),
	slot(0, 1, 0, 18.9), slot(0, 13.6, 0, 19.3), slot(1, 6.4, 0, 0.7), slot(1, 23, 0, 3.2), slot(1, 4.4, 0, 12.3), slot(1, 9, 0, 12.2), slot(1, 22.6, 0, 12.2),
}

func dinnerSlots() []Object {
	return slices.Concat(gossipSlots, recipeSlots, cellarItemSlots, atticItemSlots, itemSlots)
}

// ingredients are the things that can go into the soup. The drawing of each one is in the browser, under the same ID.
var ingredients = []ingredient{
	{"dentures", "a dentadura", "quem sorri o tempo todo e não tem rosto"},
	{"pineapple", "o abacaxi", "quem tem coroa, espinho e nenhum súdito"},
	{"duck", "o pato", "quem anda igual ao general e fala mais claro"},
	{"sock", "a meia furada", "quem perdeu o par e ganhou um buraco"},
	{"mustache", "o bigode", "o que o general perde quando espirra"},
	{"crown", "a coroa", "o que a condessa só tira para o banho, e olhe lá"},
	{"skull", "a caveira", "quem levou o regime longe demais"},
	{"umbrella", "o guarda-chuva", "o que só some em dia de chuva"},
}

var gossipLines = map[string][]string{
	gossipNext: {
		"%[1]s fica logo ao lado %[4]s, na cadeira mais perto da porta. Assim, quando o assunto acabar, dá para fugir.",
		"Quero %[3]s logo ao lado %[4]s, e do lado da porta. Os dois roncam no mesmo tom.",
	},
	gossipApart: {
		"%[1]s e %[2]s não podem sentar lado a lado. Da última vez, sobrou para o lustre.",
		"Nunca ponham %[3]s ao lado %[4]s. Ainda tem purê na cortina.",
	},
	gossipGap: {
		"Entre %[3]s e %[2]s vai uma pessoa só. Ela ainda não foi avisada.",
		"Uma cadeira, e só uma, separa %[3]s e %[2]s. É a distância de um garfo.",
	},
	gossipFirst: {
		"%[1]s na cadeira da ponta, ao lado da porta. É quem some na hora da conta.",
	},
	gossipLast: {
		"%[1]s na cadeira da ponta, ao lado do piano. Alguém tem que abafar aquilo.",
	},
	gossipInner: {
		"%[1]s não fica em nenhuma ponta. Da última vez, caiu e levou a toalha junto.",
		"Nada de pôr %[3]s em uma das pontas. A cadeira de lá já foi consertada duas vezes.",
	},
	gossipSide: {
		"%[1]s senta mais perto da porta do que %[2]s. Tem a ver com feijão.",
		"Entre a porta e %[2]s, em qualquer cadeira, quero %[3]s. Serve de para-vento.",
	},
}

var gossipTitles = []string{"Fofoca da cozinha", "Recado do general", "Bilhete do garçom", "Caderninho da intriga", "Conversa ouvida atrás da porta", "Lista de inimizades"}

var decoyNotes = []page{
	{Title: "Convite do jantar", Text: "Traje de gala. Favor chegar com fome e sair com vida, na medida do possível."},
	{Title: "Regras do general à mesa", Text: "Cotovelos fora da mesa. Dentes dentro da boca. Medalhas não são talheres."},
	{Title: "Reclamação do garçom", Text: "Servi à esquerda e fui vaiado. Servi à direita e fui vaiado. Hoje eu sirvo de longe, jogando."},
	{Title: "Bilhete preso na torneira", Text: "Não beba. Não lave. Não pergunte."},
	{Title: "Página de outra receita", Text: "Bolo de ontem: pegue o bolo de anteontem e espere."},
}

func dinnerMystery(d *draw) {
	r, m, size := d.r, &d.m, chestSize(d.people)

	// The dinner guests, in the order of the options of the crime, which gives nothing away
	names := dinnerQuestions[0].Options
	invited := r.Perm(len(names))[:size]
	slices.Sort(invited)
	for _, i := range invited {
		m.guests = append(m.guests, names[i])
	}
	var list []gossip
	m.seats, list = drawSeats(r, size)
	m.answers[puzzleSeats] = "Da porta para o piano, a mesa era " + m.seating() + "."

	put := d.letter
	downstairs, upstairs := deal(r, gossipSlots), deal(r, recipeSlots)
	titles, joke, used := r.Perm(len(gossipTitles)), r.Perm(len(decoyNotes)), map[string]int{}
	for i, f := range list {
		lines := gossipLines[f.kind]
		line := lines[used[f.kind]%len(lines)]
		used[f.kind]++
		a, b := m.guests[f.a], m.guests[f.b]
		put(downstairs(), page{gossipTitles[titles[i]], fill4(line, a, b), puzzleSeats, true})
	}
	put(downstairs(), decoyNotes[joke[0]])
	put(downstairs(), decoyNotes[joke[1]])

	d.recipe("Receita da sopa", ingredients, upstairs, cellarItemSlots, atticItemSlots, itemSlots)
	put(upstairs(), decoyNotes[joke[2]])

	m.keys = r.Perm(len(beasts))

}

// fill4 writes the gossip: %[1]s is person a at the start of the sentence, %[2]s is b, %[3]s is a in the middle and %[4]s is "de b".
func fill4(line, a, b string) string {
	text := strings.NewReplacer("%[1]s", capital(a), "%[2]s", b, "%[3]s", a, "%[4]s", of(b)).Replace(line)
	return "\"" + text + "\""
}
