﻿# Git Commit Log (Project Proposal)

Generated with:

```batch
git log --graph --all --stat --since="2026-10-17 00:00:00" --until="2026-11-11 23:59:59"
```

Log content:

```
* commit 7c8a6ce2e8dcb72418f3ef75e9c6b6a3a843262e
| Author: zsynostic <tnhhuy2531@clc.fitus.edu.vn>
| Date:   Tue Nov 10 23:37:00 2026 +0700
| 
|     Update proposal
| 
|  PROJECTPROPOSAL/ChefGuard Presentation.pdf | Bin 9542926 -> 3948684 bytes
|  PROJECTPROPOSAL/report.md                  | 427 ++++++++++++++++++++-------
|  2 files changed, 316 insertions(+), 111 deletions(-)
| 
* commit d2f563977b974fa973dc06c26063dd8bd0d8d11e
| Author: zsynostic <tnhhuy2531@clc.fitus.edu.vn>
| Date:   Sat Oct 31 00:17:08 2026 +0700
| 
|     Upload data files
| 
|  data/recipes.json    | 630 +++++++++++++++++++++++++++++++++++++++++++++++++
|  data/shelf_life.json | 103 ++++++++
|  2 files changed, 733 insertions(+)
|   
| * commit ca1bcf232d25e6585da6366ab118b6dc7cb7e9ed
| | Author: tndung2533-arch <tndung2533@clc.fitus.edu.vn>
| | Date:   Fri Oct 30 21:42:49 2026 +0700
| | 
| |     Add raw receipt images and ground truth dataset JSON
| | 
| |  data/ground_truth_receipts.json | 1259 +++++++++++++++++++++++++++++++++++
| |  data/receipts_raw/BHX_01.jpg    |  Bin 0 -> 33437 bytes
| |  data/receipts_raw/BHX_02.jpg    |  Bin 0 -> 45721 bytes
| |  data/receipts_raw/BHX_03.jpg    |  Bin 0 -> 43957 bytes
| |  data/receipts_raw/BHX_04.jpg    |  Bin 0 -> 47224 bytes
| |  data/receipts_raw/BHX_05.jpg    |  Bin 0 -> 52500 bytes
| |  data/receipts_raw/BHX_06.jpg    |  Bin 0 -> 34410 bytes
| |  data/receipts_raw/BHX_07.jpg    |  Bin 0 -> 29243 bytes
| |  data/receipts_raw/BHX_08.jpg    |  Bin 0 -> 31068 bytes
| |  data/receipts_raw/BHX_09.jpg    |  Bin 0 -> 45915 bytes
| |  data/receipts_raw/BHX_10.jpg    |  Bin 0 -> 41518 bytes
| |  data/receipts_raw/BHX_11.jpg    |  Bin 0 -> 36202 bytes
| |  data/receipts_raw/BHX_12.jpg    |  Bin 0 -> 47222 bytes
| |  data/receipts_raw/COOP_01.jpg   |  Bin 0 -> 25376 bytes
| |  data/receipts_raw/COOP_02.jpg   |  Bin 0 -> 39000 bytes
| |  data/receipts_raw/COOP_03.jpg   |  Bin 0 -> 10758 bytes
| |  data/receipts_raw/COOP_04.jpg   |  Bin 0 -> 14583 bytes
| |  data/receipts_raw/COOP_05.jpg   |  Bin 0 -> 37242 bytes
| |  data/receipts_raw/COOP_06.jpg   |  Bin 0 -> 45894 bytes
| |  data/receipts_raw/COOP_07.jpg   |  Bin 0 -> 39332 bytes
| |  data/receipts_raw/WIN_01.jpg    |  Bin 0 -> 36175 bytes
| |  data/receipts_raw/WIN_02.jpg    |  Bin 0 -> 60777 bytes
| |  data/receipts_raw/WIN_03.jpg    |  Bin 0 -> 62159 bytes
| |  data/receipts_raw/WIN_04.jpg    |  Bin 0 -> 62199 bytes
| |  data/receipts_raw/WIN_05.jpg    |  Bin 0 -> 30396 bytes
| |  data/receipts_raw/WIN_06.jpg    |  Bin 0 -> 20925 bytes
| |  data/receipts_raw/WIN_07.jpg    |  Bin 0 -> 47602 bytes
| |  27 files changed, 1259 insertions(+)
| |   
| *   commit ebb2223c891a706bea3c330027c455d155ac9332
| |\  Merge: 82d78e4 8f39bb9
| | | Author: tndung2533-arch <tndung2533@clc.fitus.edu.vn>
| | | Date:   Fri Oct 30 21:39:52 2026 +0700
| | | 
| | |     Merge branch 'dev' of https://github.com/giahuycaonguyen9-cmyk/Larpers into feature/dung-tests
| | | 
| | * commit 8f39bb955761c22b97892140658ae654ba418513
| | | Author: 25127347-Cao Nguyễn GIa Huy <giahuycaonguyen9@gmail.com>
| | | Date:   Thu Oct 29 21:25:22 2026 +0700
| | | 
| | |     feat: setup week 5 infrastructure and router.py
| | | 
| | |  .gitignore    | 18 +++++++++++++
| | |  READEME.md    | 16 +++++++++++
| | |  scr/engine.py |  0
| | |  scr/router.py | 76 +++++++++++++++++++++++++++++++++++++++++++++++++++++
| | |  scr/web.py    |  0
| | |  5 files changed, 110 insertions(+)
| | | 
| | * commit 35c9930407a86ede0723ff21b83a13d652f6ce8d
| |/  Author: 25127347-Cao Nguyễn GIa Huy <giahuycaonguyen9@gmail.com>
|/|   Date:   Wed Oct 28 23:14:51 2026 +0700
| |   
| |       feat: setup project structure and router.py
| |   
| |    .gitignore           | 0
| |    READEME.md           | 0
| |    data/recipes.json    | 0
| |    data/shelf_life.json | 0
| |    scr/router.py        | 0
| |    tests/test_sample.py | 0
| |    6 files changed, 0 insertions(+), 0 deletions(-)
| | 
| * commit 82d78e48b91614c16536f8fee430068bb81c4a2b
|/  Author: tndung2533-arch <tndung2533@clc.fitus.edu.vn>
|   Date:   Tue Oct 27 19:31:41 2026 +0700
|   
|       Add benchmark test dataset Excel file
|   
|    ingredients.xlsx | Bin 0 -> 9955 bytes
|    1 file changed, 0 insertions(+), 0 deletions(-)
|   
| * commit c8235f22f83319ef5060123940b14a5bdd8da312
| | Author: tehphc <tini3503@gmail.com>
| | Date:   Fri Oct 30 20:49:05 2026 +0700
| | 
| |     Add files via upload
| | 
| |  users and inventory json files/inventory.json | 26 +++++++++++++++++++++++
| |  users and inventory json files/users.json     | 20 +++++++++++++++++
| |  2 files changed, 46 insertions(+)
| | 
| * commit bc53b1ae094f613c2d555bfc4d507b5e560726ea
| | Author: tehphc <tini3503@gmail.com>
| | Date:   Fri Oct 30 20:48:50 2026 +0700
| | 
| |     README for users and inventory json files
| | 
| |  users and inventory json files/README.md | 19 +++++++++++++++++++
| |  1 file changed, 19 insertions(+)
| | 
| * commit 66f3a57e6b32649b5699a8f9a82f0e61ea08ab98
| | Author: tehphc <tini3503@gmail.com>
| | Date:   Sun Oct 25 23:11:04 2026 +0700
| | 
| |     Update algo.md
| | 
| |  Priority and Expiry Date/algo.md | 11 +++++++++--
| |  1 file changed, 9 insertions(+), 2 deletions(-)
| | 
| * commit 1714cec795bdbc58f1dbca2d1f0accfb8555976d
| | Author: tehphc <tini3503@gmail.com>
| | Date:   Sun Oct 25 23:10:06 2026 +0700
| | 
| |     Update algo.md
| | 
| |  Priority and Expiry Date/algo.md | 4 ++++
| |  1 file changed, 4 insertions(+)
| | 
| * commit 29c06b0bdc099fba776a460dd8eef9e64f03e22b
| | Author: tehphc <tini3503@gmail.com>
| | Date:   Sun Oct 25 23:07:47 2026 +0700
| | 
| |     README for Priority and Expiry Date
| | 
| |  Priority and Expiry Date/README.md | 10 ++++++++++
| |  1 file changed, 10 insertions(+)
| | 
| * commit 7742e233f90c5455a59624e0794b9ffb9a74b4e0
|/  Author: tehphc <tini3503@gmail.com>
|   Date:   Sun Oct 25 22:56:29 2026 +0700
|   
|       Created the logic for prioritizing ingredients and checking expiry date
|   
|    Priority and Expiry Date/algo.md | 36 ++++++++++++++++++++++++++++++++++++
|    1 file changed, 36 insertions(+)
|   
| * commit f4440c2596cb8feb84626b581ab26c87b72320eb
| | Author: Hoang Nguyen <268846531+hhoangus@users.noreply.github.com>
| | Date:   Thu Oct 29 18:35:08 2026 +0700
| | 
| |     Add files via upload
| | 
| |  app_demo.py | 419 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++
| |  1 file changed, 419 insertions(+)
| | 
| * commit 240cec2ce358e5354abce4645e74e93931108501
|/  Author: Hoang Nguyen <268846531+hhoangus@users.noreply.github.com>
|   Date:   Tue Oct 27 20:23:55 2026 +0700
|   
|       Add files via upload
|   
|    kich_ban_demo.md | 125 +++++++++++++++++++++++++++++++++++++++++++++++++++
|    1 file changed, 125 insertions(+)
|   
*   commit 276c0198e16f1ed3193f7bbede646205009962cf
|\  Merge: dd8e49b a1d6b38
| | Author: 25127347-Cao Nguyễn GIa Huy <giahuycaonguyen9@gmail.com>
| | Date:   Wed Oct 21 23:52:40 2026 +0700
| | 
| |     Merge pull request #1 from giahuycaonguyen9-cmyk/proposal-updates
| |     
| |     Upload project proposal
| | 
| * commit a1d6b38f27c57fa2bfd57ed3057349d7681f324c
| | Author: zsynostic <tnhhuy2531@clc.fitus.edu.vn>
| | Date:   Wed Oct 21 23:41:26 2026 +0700
| | 
| |     Add git commit log
| | 
| |  PROJECTPROPOSAL/Git Commit Log.md | 45 +++++++++++++++++++++++++++++++++++
| |  1 file changed, 45 insertions(+)
| | 
| * commit c0b90dcde1787c0c3ce5e1629a0fdefc0baa0fe3
|/  Author: zsynostic <tnhhuy2531@clc.fitus.edu.vn>
|   Date:   Wed Oct 21 23:41:05 2026 +0700
|   
|       Upload proposal
|   
|    PROJECTPROPOSAL/ChefGuard Presentation.pdf | 55287 +++++++++++++++++++++++
|    PROJECTPROPOSAL/README.md                  |    45 +-
|    PROJECTPROPOSAL/README.pdf                 |   Bin 0 -> 71073 bytes
|    PROJECTPROPOSAL/report.md                  |   238 +-
|    PROJECTPROPOSAL/report.pdf                 |   Bin 0 -> 176096 bytes
|    5 files changed, 55496 insertions(+), 74 deletions(-)
| 
* commit dd8e49b1143404f2bbc55b9ab7973e6553cb9c2d
| Author: 25127347-Cao Nguyễn GIa Huy <giahuycaonguyen9@gmail.com>
| Date:   Mon Oct 19 15:33:52 2026 +0000
| 
|     move: chuyển folder README vao de xuat du an
| 
|  {README => PROJECTPROPOSAL}/README.md | 0
|  1 file changed, 0 insertions(+), 0 deletions(-)
| 
* commit a5c9e4bd4da7ca9fd6356daafb4de40dddfd53d5
  Author: 25127347-Cao Nguyễn GIa Huy <giahuycaonguyen9@gmail.com>
  Date:   Mon Oct 19 15:23:16 2026 +0000
  
      docs: cập nhật đề tài ChefGuard
  
   PROJECTPROPOSAL/report.md | 64 +++++++++++++++++++++++++++++++++++++++++++++
   README.md                 |  8 ------
   README/README.md          | 20 ++++++++++++++
   3 files changed, 84 insertions(+), 8 deletions(-)
```
