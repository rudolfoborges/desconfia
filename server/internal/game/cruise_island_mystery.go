package game

// What changes in each match of A ilha que não está no mapa: the order of the map and where its pieces are, the drawing
// that the plane needs, which parts are missing and which side the tide pulls first.

var tornSlots = []Object{
	slot(0, 2.4, 0, 6.4), slot(0, 8.4, 0, 1.4), slot(0, 21.6, 0, 6.6), slot(0, 28.9, 0, 6.6), slot(0, 2.2, 0, 11), slot(0, 11.2, 0, 11.2), slot(0, 21.4, 0, 12.2),
	slot(1, 3.6, 0, 4.6), slot(1, 11.4, 0, 3.4), slot(1, 20.6, 0, 3.4), slot(1, 11.4, 0, 8.6), slot(1, 20.6, 0, 8.6), slot(1, 28.6, 0, 8.2), slot(1, 24.2, 0, 7.4),
	slot(2, 9, 0, 2.4), slot(2, 28.6, 0, 3), slot(2, 22.6, 0, 9.4),
}

// tornFalls are where the wind and the gulls leave the pieces: always near the table.
var tornFalls = spots(0, 11.4, 1.6, 15.4, 1.4, 19.7, 1.4, 11.6, 4.4, 13.4, 5.6, 17.4, 5, 19.6, 4.4, 8.6, 5.6, 11.4, 6.6, 17.2, 6.5)

var partSlots = spots(-1, 18.2, 2.2, 21.9, 1.6, 21.9, 12.2, 28.9, 6.4, 24.6, 9.6, 26.6, 3.4)

func islandMystery(d *draw) {
	d.tornMap(deal(d.r, tornSlots))
	d.sand()
	d.magnet(deal(d.r, partSlots))
	d.refloat()
}
