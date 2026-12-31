# Macro logic — from the user's Dota base, translated to LoL

Panel macro di tool bukan statistik hafalan. Input matchup, output rencana objektif.

## Objektif pertama: Herald atau Dragon
- Duo lane (bot) scaling + AoE kuat early, fight bawah menang -> Dragon.
- Duo lane lemah early, atau top lane menang matchup -> main atas, Herald.
- Objektif pertama ditentukan matchup lane, bukan urutan tetap.

## Draft kuat fight early
- Komposisi early fight yang menang skirmish bisa ambil dua objektif sekaligus:
  Dragon dulu, rotasi Herald, atau sebaliknya, karena lawan tidak berani contest dua-duanya.

## Steal dan war kompleks
- Baron lane (top) yang kuat bisa steal Herald sendirian saat lawan commit Dragon.
- Mid lane kompleks (banyak spell, wave clear, mobilitas): masuk steal Herald,
  keluar, lalu war di mid. Urutannya in - steal - out - war, bukan fight frontal di pit.

## Fokus Dragon lane
- Kalau rencana kuatkan Dragon lane, wajib berani war early 5v5 di Dragon lane.
- Baron lane (top) wajib join ke Dragon lane 40 detik sebelum objektif, bukan
  datang saat fight sudah mulai. Telat join berarti rencana Dragon gagal.
- Tool menampilkan timer join: objektif spawn dikurangi 40 detik = batas top
  harus sudah bergerak.

## Cek sebelum join
- Sebelum baron lane bergerak join, cek lawan: all-in di Herald, atau berani
  war 5v5 di Dragon lane dengan full resource (ultimate, summoner spell, HP/mana penuh).
- Lawan all-in Herald berarti Dragon gratis, tidak perlu war.
- Lawan berani 5v5 full resource berarti join wajib tepat waktu dan resource
  tim sendiri harus siap, bukan datang setengah.
- Tool menampilkan cek ini sebagai gerbang sebelum timer join jalan.

## Dapat dua objektif: Dragon + Herald
Syaratnya baron lane sanggup sendirian:
- Nahan Herald: tarik keluar pit, reset Herald, rusuhin smite lawan.
- Pegang 5 hero lawan sendirian, berani trigger resource core lawan keluar.
- Survive itu nilai plus besar, sambil nunggu smite tim sendiri dan Dragon
  lane join sesudah ambil Dragon.
- Tidak sanggup: pilih salah satu objektif saja.

## Menari di Herald
- Menari di Herald itu Dragon lane ikut juga, bareng mid, support, baron.
  Jadinya 4 lawan 5, satu orang tim sendiri yang pegang smite ambil Dragon.
- Tugasnya nahan dan trigger resource lawan, ini paling krusial.
- Dragon lane tidak boleh kena kill.
- Semua tidak boleh mati, kecuali baron lane boleh jadi tumbal.

## Yang ditulis tool
1. Input: matchup bot, matchup top, kekuatan early fight draft, kompleksitas mid.
2. Output: saran objektif pertama, peluang ambil dua objektif, opsi steal Herald,
   dan rencana war sesudahnya.
3. Alasan selalu ditampilkan, bukan angka hitam.

## Mid pegang kendali (31 Des 2026)
- Mid menang lane = roam duluan ke dragon/herald, mid kalah = tim telat semua objektif.
- Mid hero power lawan hero range + bisa in-out war + immobilizer = jadi abu,
  tidak bisa masuk, tidak bisa keluar, kena kunci di tengah.
- Scouting per pemain wajib: hero andalan, jumlah game, win rate, hero jebakan
  (nama besar data jelek), ban wajib lawan dia, counter pick core-nya.

## Keputusan coach (31 Des 2026)
- Game mau dibawa ke mana itu keputusan coach: "baku hantam" early (dari awal tidak takut tukar damage, berani trade, berani fight, tukar core) atau main late.
- Main late wajib satu hero jaminan late game. Tanpa itu nahan early = kalah pelan.
- Core 1 siapa dan ditaruh di mana: mid, smith, atau dragon lane.
  Itu menentukan gold dan objektif dialirkan ke lane mana, sisanya pendukung.
- Draft salah = tidak jelas mau ke mana (contoh C9 game 5 KC).

## Decision objektif (31 Des 2026)
- Penilaian objektif harus bulat: A ya A, B ya B. Gabisa bimbang.
- Ambil = berlima resource penuh. Lepas = lepas sekalian, ambil yang lain.
- Setengah-setengah = datang telat satu-satu, mati bergiliran (C9 vs KC Worlds 2026).
- Koreksi seri KC-C9: G5 KC menang eksekusi bukan draft, G4 menang mekanik
  bukan counter. Seri ditentukan decision fight, bukan draft saja.
- Hero late wajib diprotect apapun yang terjadi: ward jalur, support nempel,
  jungle cover, objektif kalah dilepas asal dia farm dan tidak mati.
- Percuma AI 100% winrate kalau decision in game abu-abu. (user, 31 Des 2026)
  Tool wajib kasih decision bulat, bukan angka peluang saja.

## Anchor first pick (31 Des 2026)
- First pick = anchor flex, penentu gameplay: burst, scaling, AoE tinggi,
  atau "baku hantam" dari awal (dari awal tidak takut tukar damage, berani trade, berani fight, tukar core). Pick sesudahnya ngikut anchor.
- Ban fase kedua = ban counter hero yang sudah diambil sendiri.
- Yakin draft sendiri, confidence, tidak peduli draft lawan,
  jalanin job masing-masing sesuai rencana.

## Triangle komposisi hero (31 Des 2026)
Wajib ada tiga:
1. Tahan badan (frontline).
2. AoE / scaling.
3. Core, entah smith atau dragon lane, yang penting ada 1 hero damage.
