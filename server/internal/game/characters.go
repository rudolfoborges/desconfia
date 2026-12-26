package game

import "slices"

// Characters são os personagens de quem joga. Visual, cor e jeito ficam em web/src/characters.ts, com o mesmo id.
// Precisa haver um para cada vaga, porque ninguém repete.
var Characters = []string{"turista", "atriz", "detetive", "chef", "magico", "fortao"}

func (g *Game) characterTaken(id string) bool {
	return slices.ContainsFunc(g.players, func(p *player) bool { return p.character == id })
}

// drawCharacter sorteia um personagem livre para quem acaba de chegar.
func (g *Game) drawCharacter() string {
	free := slices.DeleteFunc(slices.Clone(Characters), g.characterTaken)
	return free[g.rng.IntN(len(free))]
}

// pickCharacter troca o personagem fora da partida. Quem escolheu primeiro fica com ele;
// quem só recebeu no sorteio troca com quem pediu, senão ninguém escolheria em uma sala cheia.
func (g *Game) pickCharacter(p *player, id string) {
	if g.phase == Playing || !slices.Contains(Characters, id) {
		return
	}
	for _, other := range g.players {
		if other == p || other.character != id {
			continue
		}
		if other.chose {
			return
		}
		other.character = p.character
	}
	p.character, p.chose = id, true
}
