package game

import "slices"

// What changes in each match of Homem ao mar: where the dolls drift, the way of the melon, which holes open and where the rocks are.

// The buffet and the salon, with the two doorways between them.
var melonArea = Area{9.2, 0.3, 20.4, 12.7}

// The footlights keep it off the stage.
var melonRooms = []Area{{10.45, 0.3, 20.4, 12.7}, {9.2, 7.4, 20.4, 12.7}}

var melonStarts = []Object{slot(0, 11.2, 0, 11.3), slot(0, 18.6, 0, 10.6), slot(0, 14.8, 0, 9.3)}

var melonDrains = []Object{slot(0, 15.2, 0, 1.5), slot(0, 12.2, 0, 5.6), slot(0, 18.8, 0, 4.8)}

func overboardSlots() []Object { return slices.Concat(melonStarts, melonDrains) }

func overboardMystery(d *draw) {
	d.rescue()
	d.melon(melonArea, melonRooms, pick(d.r, melonStarts), pick(d.r, melonDrains))
	d.leak()
	d.helm()
}
