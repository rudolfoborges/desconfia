package game

// What the inspector asks. Every question is about the cheese or the group, so that two people can give the same answer.
var inquiries = []inquiry{
	{"De quem é o queijo?", [4]string{"Da minha tia", "Do capitão", "Ele é independente", "Que queijo?"}},
	{"Qual é o nome do queijo?", [4]string{"Adalberto", "Jussara", "Queijo Júnior", "Doutor Mofo"}},
	{"Para que serve um queijo de 200 quilos?", [4]string{"Decoração", "Companhia", "Lastro do navio", "Café da manhã"}},
	{"De onde ele veio?", [4]string{"Da Lua", "De uma herança", "De uma vaca só", "Do andar de baixo"}},
	{"Por que o queijo está de chapéu?", [4]string{"É tímido", "É careca", "Está de férias", "Pergunte a ele"}},
	{"Que cheiro é esse?", [4]string{"É o mar", "É o meu cunhado", "É perfume importado", "Não sinto nada"}},
	{"Quem autorizou esta viagem?", [4]string{"O médico", "A mãe do queijo", "O horóscopo", "Ninguém. Somos rebeldes"}},
	{"O que havia na mala verde?", [4]string{"Meias", "Outra mala verde", "Saudade", "Um advogado"}},
	{"Quantas pessoas sabem disso?", [4]string{"Duas", "Duas e meia", "O navio inteiro", "Agora, o senhor"}},
	{"Onde vocês estavam ontem à noite?", [4]string{"Dormindo", "Dançando", "Dentro do queijo", "Em reunião"}},
	{"Qual é a profissão do queijo?", [4]string{"Modelo", "Aposentado", "Segurança", "Influenciador"}},
	{"Por que o rato está de gravata?", [4]string{"Tem entrevista", "É o gerente", "Foi promovido", "É o noivo"}},
	{"O que vocês vão fazer no porto?", [4]string{"Turismo", "Um fondue", "Fugir", "Pedir desculpas"}},
	{"Como vocês conheceram o queijo?", [4]string{"Na feira", "Pela internet", "No elevador", "Ele que nos achou"}},
	{"O queijo tem documento?", [4]string{"Tem dois, e brigam", "O rato comeu", "Só carteirinha de clube", "Ele é menor de idade"}},
	{"Quem cuida dele à noite?", [4]string{"A vizinha", "Um cachorro", "Ele se vira", "Fazemos rodízio"}},
}
