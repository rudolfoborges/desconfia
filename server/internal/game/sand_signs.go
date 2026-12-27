package game

// sign is what the plane can read. The size follows the group: 0 for two people, 1 for up to four, 2 for more.
type sign struct {
	size int
	rows [sandRows]string
}

// sandSigns are drawn as seen from the springboard, which looks to +z: the bow is on the right, and the first row is the
// farthest one.
var sandSigns = []sign{
	{0, [sandRows]string{"...#..", "#####.", "...#..", "......"}}, // an arrow
	{0, [sandRows]string{".#..#.", ".####.", ".#..#.", "......"}}, // an H
	{0, [sandRows]string{"#...#.", ".#.#..", "..#...", ".#.#.."}}, // an X with one long leg
	{0, [sandRows]string{".#..#.", "......", "#....#", ".####."}}, // a smile

	{1, [sandRows]string{"..#...", "..##..", "#....#", ".####."}}, // a boat
	{1, [sandRows]string{"..##..", ".#..#.", "######", "......"}}, // a roof
	{1, [sandRows]string{"..#...", "#.#.#.", "#####.", "..#..."}}, // a cactus
	{1, [sandRows]string{".####.", "....#.", "..##..", "..#..."}}, // a question mark

	{2, [sandRows]string{".###.#", "#...##", ".###.#", "......"}}, // a fish
	{2, [sandRows]string{"#....#", "##..##", "######", "......"}}, // a crown
	{2, [sandRows]string{"..##..", ".#..#.", "#....#", "######"}}, // a pyramid
	{2, [sandRows]string{"#.##.#", ".####.", ".#..#.", "#....#"}}, // a crab
}

// cells is the drawing with one bit for each cell of the floor, as in sandCell.
func (s sign) cells() int {
	var out int
	for r, row := range s.rows {
		for c, mark := range row {
			if mark == '#' {
				out |= 1 << ((sandRows-1-r)*sandCols + sandCols - 1 - c)
			}
		}
	}
	return out
}
