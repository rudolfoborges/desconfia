package game

// What changes in each match of A noite do karaokê: where the trays are and which songs come up.

// The lamp shines along the port side, from the hold to the bow.
const lampYaw = 1.5707963267948966

var traySlots = spots(-1, 5.2, 2.2, 14.8, 5.2, 5.4, 9, 9.4, 10.4, 13.2, 11.2, 11.6, 2.4)

func karaokeMystery(d *draw) {
	d.statue()
	d.glasses()
	d.mirrors(deal(d.r, traySlots))
	d.karaoke()
}
