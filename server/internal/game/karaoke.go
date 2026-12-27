package game

import (
	"math"
	"slices"
)

// The karaoke: the screen with the lyrics is on the bridge, and the microphone is on the stage. Who reads dictates the
// word that is missing, and who sings has a few seconds to choose it among others that rhyme. The audience forgives
// some mistakes, more when there is somebody in it, and then asks for another song.

const (
	puzzleKaraoke = "karaoke"

	songLines   = 10
	songCount   = 4.0 // seconds to get ready
	songBeat    = 6.0 // seconds for the first word
	songHurry   = 0.2 // less for each line
	songDeaf    = 0.4 // a second tap, or a late one, is not an answer to the line that has just come
	songPatient = 2   // mistakes the audience forgives by itself
	songFans    = 2   // and how many more, one for each person watching
	songNobody  = 0   // the index of the song while nobody sings
	songGiven   = 0.8 // how long the screen shows how the last word went
)

type Karaoke struct {
	Song    int // index in songs, plus 1; 0 while the stage is empty
	Last    int // the song before this one, which does not repeat
	Line    int // -1 during the count
	Left    float64
	Wrong   int
	Order   []int // the options of this line, shuffled: 0 is the right one
	Verdict int   // 1 if the last word was right, 2 if it was not
}

func (d *draw) karaoke() { d.toys.Karaoke.Last = 1 + d.r.IntN(len(songs)) }

func (t Karaoke) line() (verse, bool) {
	if t.Song == songNobody || t.Line < 0 || t.Line >= songLines {
		return verse{}, false
	}
	return songs[t.Song-1].verses[t.Line], true
}

// lineTime is how long the singer has for this line.
func (t Karaoke) lineTime() float64 { return songBeat - songHurry*float64(t.Line) }

func (g *Game) usePrompter(p *player) {
	switch {
	case g.solvedNote(p, puzzleKaraoke):
	case !g.canSolve(puzzleKaraoke):
		g.note(p, "karaoke-early", "")
	default:
		p.knows[puzzleKaraoke] = true
		g.open(p, kindPrompter, Open{})
		g.showLyrics()
	}
}

func (g *Game) useKaraoke(p *player) {
	t := &g.toys.Karaoke
	switch {
	case g.solvedNote(p, puzzleKaraoke):
	case !g.canSolve(puzzleKaraoke):
		g.note(p, "karaoke-early", "")
	case t.Song != songNobody && g.vacant(p, kindKaraoke) && g.spoiled(p, kindPrompter): // before a song, the screen is empty
	case t.Song == songNobody && g.at(kindPrompter) == nil:
		g.note(p, "karaoke-alone", "")
	default:
		g.open(p, kindKaraoke, Open{})
		if t.Song == songNobody {
			g.nextSong()
		}
		g.showSong()
	}
}

// nextSong starts the count for a song that is not the last one.
func (g *Game) nextSong() {
	t := &g.toys.Karaoke
	n := g.rng.IntN(len(songs) - 1)
	if n+1 >= t.Last {
		n++
	}
	*t = Karaoke{Song: n + 1, Last: n + 1, Line: -1, Left: songCount}
	g.redrawn(kindPrompter)
	g.showLyrics()
}

func (g *Game) sing(p *player, option int) {
	t := &g.toys.Karaoke
	if _, on := t.line(); !on || t.lineTime()-t.Left < songDeaf || !g.handling(p, kindKaraoke) || option < 0 || option >= len(t.Order) {
		return
	}
	g.touch(p)
	g.done.idle = 0
	g.word(p, t.Order[option] == 0)
}

// word moves on to the next line, for better or worse.
func (g *Game) word(p *player, right bool) {
	t := &g.toys.Karaoke
	if t.Verdict = 1; !right {
		t.Verdict = 2
		t.Wrong++
		p.mess++
		if t.Wrong > g.patience() {
			g.booed(p)
			return
		}
	}
	g.all(Event{Kind: map[bool]string{true: "verse", false: "sour"}[right], Who: p.id, ID: kindKaraoke, Turn: t.Line})
	if t.Line++; t.Line >= songLines {
		actors := []*player{p}
		if reader := g.at(kindPrompter); reader != nil {
			actors = append(actors, reader)
		}
		t.Song = songNobody
		g.solve(puzzleKaraoke, append(actors, g.fans()...)...)
		return
	}
	g.nextLine()
}

func (g *Game) nextLine() {
	t := &g.toys.Karaoke
	t.Left, t.Order = t.lineTime(), g.rng.Perm(4)
	g.showLyrics()
	g.showSong()
}

func (g *Game) booed(p *player) {
	t := &g.toys.Karaoke
	line := t.Line
	*t = Karaoke{Last: t.Last}
	g.release(kindKaraoke)
	g.all(Event{Kind: "booed", Who: p.id, ID: kindKaraoke, Turn: line})
	g.showLyrics()
}

// fans are the people in front of the stage, who are not singing.
func (g *Game) fans() []*player {
	var list []*player
	for _, p := range g.players {
		if p.free() && p.panel != kindKaraoke && p.pos.F == 0 && divaSalon.holds(p.pos) {
			list = append(list, p)
		}
	}
	return list
}

func (g *Game) patience() int { return songPatient + min(songFans, len(g.fans())) }

func (g *Game) tickKaraoke(dt float64) {
	t := &g.toys.Karaoke
	if t.Song == songNobody || g.done.done[puzzleKaraoke] {
		return
	}
	singer := g.at(kindKaraoke)
	if singer == nil {
		*t = Karaoke{Last: t.Last}
		g.showLyrics()
		return
	}
	if t.Left -= dt; t.Left > 0 {
		return
	}
	if t.Line < 0 {
		t.Line = 0
		g.nextLine()
		return
	}
	g.word(singer, false) // silence is also a wrong word
}

// showSong tells the singer the verse with a hole and the words that fit in it, never which one is right.
func (g *Game) showSong() {
	t := &g.toys.Karaoke
	if t.Song == songNobody {
		return
	}
	s := Show{Kind: kindKaraoke, Nums: []int{t.Line, songLines, int(math.Ceil(t.Left * 10)), t.Wrong, g.patience(), t.Verdict}, Text: songs[t.Song-1].name}
	if v, on := t.line(); on {
		s.Names = []string{v.text}
		for _, i := range t.Order {
			s.Names = append(s.Names, v.words[i])
		}
	}
	g.show(kindKaraoke, s)
}

// showLyrics gives the reader the words of this verse and of the next one.
func (g *Game) showLyrics() {
	t := &g.toys.Karaoke
	s := Show{Kind: kindPrompter, Nums: []int{-2, songLines, 0}} // nobody on the stage
	if t.Song != songNobody {
		s.Nums = []int{t.Line, songLines, int(math.Ceil(t.Left * 10))}
		s.Text = songs[t.Song-1].name
		for _, v := range songs[t.Song-1].verses[max(0, t.Line):min(songLines, max(0, t.Line)+2)] {
			s.Names = append(s.Names, v.text, v.words[0])
		}
	}
	g.show(kindPrompter, s)
}

func (g *Game) karaokeThings() []ThingState {
	t := &g.toys.Karaoke
	if t.Song == songNobody {
		return nil
	}
	return []ThingState{{ID: kindKaraoke, N: t.Line + 2, X: float64(len(g.fans()))}}
}

type verse struct {
	text  string // the hole is an underscore
	words [4]string
}

type song struct {
	name   string
	verses []verse
}

func singable(s song) bool {
	return len(s.verses) == songLines && !slices.ContainsFunc(s.verses, func(v verse) bool { return v.words[0] == "" })
}
