# AppView仕様: app.bsky.feed

## app.bsky.feed.getTimeline

閲覧者のホームタイムラインを返す。認証が必要。

| ID            | 仕様                                                                              |
| ------------- | --------------------------------------------------------------------------------- |
| getTimeline-1 | 認証がないリクエストには401を返す                                                 |
| getTimeline-2 | 閲覧者本人とフォロー先の投稿・リポストを含める                                    |
| getTimeline-3 | フォロー先以外の投稿・リポストは含めない                                          |
| getTimeline-4 | 新しい順に並べ、cursorを指定するとそれより古いものだけを返す                      |
| getTimeline-5 | 投稿者にプロフィールレコードがなくても投稿を含め、authorはDIDとハンドルだけにする |
| getTimeline-6 | 同じ投稿・リポストは1回だけ含める                                                 |

sinceを無視し、startCursorを返さない。公式アプリはstartCursorが無いと、前回の位置からの読み込みをせず先頭から読み直すため、基本機能には影響しない。

## app.bsky.feed.getListFeed

指定したリストのメンバーの投稿とリポストを新しい順に返す。認証は任意。

| ID            | 仕様                                             |
| ------------- | ------------------------------------------------ |
| getListFeed-1 | リストのメンバーの投稿だけをfeedViewPostで返す   |
| getListFeed-2 | URIのDIDの代わりにハンドルでもリストを指定できる |

getTimelineと同じく、sinceを無視し、startCursorを返さない。

公式AppViewはハンドルを受け付けない。URIを受け取るほかのAPIと指定のしかたをそろえるため受け付ける。

## app.bsky.feed.getActorLikes

指定したアカウントがいいねした投稿を新しい順に返す。認証は任意。

| ID              | 仕様                                                                 |
| --------------- | -------------------------------------------------------------------- |
| getActorLikes-1 | 指定したアカウントがいいねした投稿をfeedViewPostで返す               |
| getActorLikes-2 | 保存していない投稿へのいいねは数えずにlimit件まで返す                |
| getActorLikes-3 | いいねの新しい順に並べ、cursorを指定するとそれより古いものだけを返す |

保存していない投稿へのいいねも数えると、中身が0件のページが続き、クライアントが空のページを読み続けるため。

## app.bsky.feed.getLikes

指定した投稿へのいいねを新しい順に返す。認証は任意。

| ID         | 仕様                                                         |
| ---------- | ------------------------------------------------------------ |
| getLikes-1 | 指定した投稿にいいねしたアカウントをprofileViewで返す        |
| getLikes-2 | 新しい順に並べ、cursorを指定するとそれより古いものだけを返す |
| getLikes-3 | URIのDIDの代わりにハンドルでも投稿を指定できる               |

公式AppViewはハンドルを受け付けない。Webクライアントの画面のURLはハンドルなので、一覧を開くたびにDIDを調べずに済むよう受け付ける。

## app.bsky.feed.getRepostedBy

指定した投稿をリポストしたアカウントを新しい順に返す。認証は任意。

| ID              | 仕様                                                         |
| --------------- | ------------------------------------------------------------ |
| getRepostedBy-1 | 指定した投稿をリポストしたアカウントをprofileViewで返す      |
| getRepostedBy-2 | 新しい順に並べ、cursorを指定するとそれより古いものだけを返す |
| getRepostedBy-3 | URIのDIDの代わりにハンドルでも投稿を指定できる               |

公式AppViewはハンドルを受け付けない。Webクライアントの画面のURLはハンドルなので、一覧を開くたびにDIDを調べずに済むよう受け付ける。

## app.bsky.feed.getQuotes

指定した投稿を引用した投稿を新しい順に返す。認証は任意。

| ID          | 仕様                                                         |
| ----------- | ------------------------------------------------------------ |
| getQuotes-1 | 指定した投稿を引用した投稿をpostViewで返す                   |
| getQuotes-2 | 新しい順に並べ、cursorを指定するとそれより古いものだけを返す |
| getQuotes-3 | URIのDIDの代わりにハンドルでも投稿を指定できる               |

公式AppViewはハンドルを受け付けない。Webクライアントの画面のURLはハンドルなので、一覧を開くたびにDIDを調べずに済むよう受け付ける。

sort=topを指定しても新しい順で返す。なくても引用は見られる便利機能なので見送った。

## app.bsky.feed.getFeedGenerators

指定したフィードジェネレーターの情報を返す。認証は任意。

| ID                  | 仕様                                                             |
| ------------------- | ---------------------------------------------------------------- |
| getFeedGenerators-1 | 指定したフィードジェネレーターをgeneratorViewで返す              |
| getFeedGenerators-2 | URIのDIDの代わりにハンドルでもフィードジェネレーターを指定できる |

公式AppViewはハンドルを受け付けない。URIを受け取るほかのAPIと指定のしかたをそろえるため受け付ける。

## app.bsky.feed.searchPosts

本文が検索クエリに一致する投稿を新しい順に返す。認証は任意。

| ID             | 仕様                                                                                    |
| -------------- | --------------------------------------------------------------------------------------- |
| searchPosts-1  | 本文がクエリに一致する投稿をpostViewで返す                                              |
| searchPosts-2  | 返信も除かずに返す                                                                      |
| searchPosts-3  | qにfrom:{ハンドルかDID}が含まれる場合、それを語として扱わず、その投稿者の投稿だけを返す |
| searchPosts-4  | authorを指定した場合、その投稿者の投稿だけを返す                                        |
| searchPosts-5  | 投稿者のハンドルが解決できない場合、空の配列を返す                                      |
| searchPosts-6  | qにfrom:meが含まれる場合、閲覧者の投稿だけを返す。未ログインなら空の配列を返す          |
| searchPosts-7  | 投稿日時の新しい順に並べる                                                              |
| searchPosts-8  | cursorを指定すると、それより古い投稿だけを返す                                          |
| searchPosts-9  | 大文字と小文字を区別しない                                                              |
| searchPosts-10 | クエリに含まれる記号は、その文字のまま本文と照らし合わせる                              |

次のパラメータは、searchPostsV2と同じ理由で無視する。

| パラメータ                       | 扱い               |
| -------------------------------- | ------------------ |
| sort=top                         | 常に新しい順で返す |
| since、until                     | 期間で絞り込まない |
| tag、mentions、domain、url、lang | 絞り込みに使わない |

## app.bsky.feed.searchPostsV2

searchPostsの後継で、公式クライアントの投稿検索はこれを使う。認証は任意。

| ID              | 仕様                                                                                                  |
| --------------- | ----------------------------------------------------------------------------------------------------- |
| searchPostsV2-1 | queryを空白で区切った語をすべて本文に含む投稿をpostViewで返す                                         |
| searchPostsV2-2 | queryを省略した場合、authorsで絞り込んだ投稿を返す                                                    |
| searchPostsV2-3 | repliesOnlyがtrueなら返信だけ、excludeRepliesがtrueなら返信以外だけを返し、どちらもなければ両方を返す |
| searchPostsV2-4 | queryもauthorsも無い場合、空の配列を返す                                                              |
| searchPostsV2-6 | queryにfrom:meが含まれる場合、それを語として扱わず、閲覧者をauthorsに加える                           |
| searchPostsV2-7 | 未ログインでfrom:meを含むqueryの場合、空の配列を返す                                                  |
| searchPostsV2-8 | authorsのハンドルがどれも解決できない場合、空の配列を返す                                             |

次のパラメータは無視する。なくても結果は返る便利機能なので、基本機能の再現を優先して見送った。

| パラメータ                                                                                                             | 扱い               |
| ---------------------------------------------------------------------------------------------------------------------- | ------------------ |
| sort=top                                                                                                               | 常に新しい順で返す |
| since、until、allTime                                                                                                  | 期間で絞り込まない |
| queryの中のto:me                                                                                                       | ただの語として扱う |
| hashtags、mentions、domains、urls                                                                                      | 絞り込みに使わない |
| languages、queryLanguage、following、hasMedia、hasVideo、threadRootUri、replyParentUri、embeddedAtUris                 | 絞り込みに使わない |
| excludeAuthors、excludeHashtags、excludeMentions、excludeDomains、excludeUrls、excludeLanguages、excludeEmbeddedAtUris | 除外に使わない     |

hashtagsなどの4つは、公式AppViewに内蔵の検索も無視している（本番のbskyでは別の検索サービスが絞り込む）。公式アプリ1.137系のハッシュタグ画面はqueryを空にしてhashtagsだけを送るので0件になるが、今の公式アプリはsearchPostsを「#タグ」で呼ぶので本文検索で見つかる。

## app.bsky.feed.getPosts

指定したURIの投稿をpostViewとして返す。認証は任意。

| ID         | 仕様                                                                            |
| ---------- | ------------------------------------------------------------------------------- |
| getPosts-1 | 指定したURIの順に投稿を並べる                                                   |
| getPosts-2 | 存在しない投稿は含めない                                                        |
| getPosts-3 | 閲覧者がいいね・リポストした投稿は、そのURIをviewer.likeとviewer.repostに含める |
| getPosts-4 | 閲覧者のプロフィールにピン留めされた投稿は、viewer.pinnedをtrueにする           |
| getPosts-5 | 投稿のいいね・リポスト・リプライ・引用の数を含める                              |
| getPosts-6 | URIのDIDの代わりにハンドルでも投稿を指定できる                                  |
| getPosts-7 | ハンドルを解決できないURIは、存在しない投稿として扱う                           |

公式AppViewはハンドルを受け付けない。URIを受け取るほかのAPIと指定のしかたをそろえるため受け付ける。

## app.bsky.feed.getPostThread

指定した投稿を中心に、親投稿とリプライを含むスレッドを返す。認証は任意。

| ID              | 仕様                                                                                |
| --------------- | ----------------------------------------------------------------------------------- |
| getPostThread-1 | 指定した投稿の親投稿とリプライをthreadViewPostに含める                              |
| getPostThread-2 | 存在しない投稿には400とNotFoundを返す                                               |
| getPostThread-3 | スレッド主がいいねした投稿は、そのいいねのURIをthreadContext.rootAuthorLikeに含める |
| getPostThread-4 | ハンドルを解決できないURIは、存在しない投稿として扱う                               |
| getPostThread-5 | リプライを古い順に並べる                                                            |
| getPostThread-6 | 1つの投稿へのリプライは20件まで含める                                               |
| getPostThread-7 | URIのDIDの代わりにハンドルでも投稿を指定できる                                      |

## app.bsky.unspecced.getPostThreadV2

アンカー投稿を中心に、親投稿とリプライを深さ付きの平坦なリストで返す。認証は任意。

| ID                 | 仕様                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------ |
| getPostThreadV2-1  | 親投稿を負のdepth、アンカー投稿をdepth 0、リプライを正のdepthとして、上から順にthreadに含める          |
| getPostThreadV2-2  | aboveがfalseのとき、親投稿を含めない                                                                   |
| getPostThreadV2-3  | 存在しない投稿はdepth 0のthreadItemNotFoundとして返す                                                  |
| getPostThreadV2-4  | アンカー投稿への直接のリプライは、件数に関わらず全て含める                                             |
| getPostThreadV2-5  | depth 1より深いリプライは、投稿ごとにbranchingFactor件までをsortの順に含める                           |
| getPostThreadV2-6  | 各threadItemPostのmoreRepliesに、replyCountから含めたリプライ数を引いた数(0未満は0)を返す              |
| getPostThreadV2-7  | sortがoldest(既定)ならリプライを古い順、newestなら新しい順に並べる                                     |
| getPostThreadV2-8  | sortがtopならリプライをいいねが多い順に並べ、同数なら新しい順にする                                    |
| getPostThreadV2-9  | スレッド主、閲覧者、フォロー中の人のリプライを、この順でsortより先に並べる                             |
| getPostThreadV2-10 | sortがtopのとき、log(3+いいね数)の大きい順に並べ、スレッド主がいいねしたリプライはその値を1.45倍にする |
| getPostThreadV2-11 | スレッド主が隠したリプライは、閲覧者自身のものを除いて含めない                                         |
| getPostThreadV2-12 | アンカー投稿への直接のリプライに含めなかったものがあれば、hasOtherRepliesをtrueにする                  |
| getPostThreadV2-13 | ルート投稿から、スレッド主の最も古いリプライを順にたどった投稿に、opThreadと連なりでの位置・件数を返す |
| getPostThreadV2-14 | opThreadの投稿を、ほかのリプライより先に並べる                                                         |
| getPostThreadV2-15 | ハンドルを解決できないURIは、存在しない投稿として扱う                                                  |

スレッド主が連なりの途中の投稿を消すと、公式と違い、その下の投稿は連なりから外れる。

## app.bsky.unspecced.getPostThreadOtherV2

アンカー投稿への直接のリプライのうち、スレッド主が隠したもの（threadgateのhiddenReplies）を返す。認証は任意。

| ID                     | 仕様                                                                                                        |
| ---------------------- | ----------------------------------------------------------------------------------------------------------- |
| getPostThreadOtherV2-1 | スレッド主が隠した、アンカー投稿への直接のリプライを、depth 1・hiddenByThreadgateをtrueにして新しい順に返す |
| getPostThreadOtherV2-2 | 閲覧者自身のリプライは返さない                                                                              |
| getPostThreadOtherV2-3 | ハンドルを解決できないURIには、空の配列を返す                                                               |

## app.bsky.feed.getAuthorFeed

指定したアカウントの投稿とリポストを新しい順に返す。認証は任意。

| ID               | 仕様                                                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------------------------- |
| getAuthorFeed-1  | 指定したアカウントの投稿をfeedViewPostで返す                                                                   |
| getAuthorFeed-2  | 解決できないハンドルには400を返す                                                                              |
| getAuthorFeed-3  | filterがposts_with_mediaのとき、画像を添付したアカウント自身の投稿だけを返し、リポストは含めない               |
| getAuthorFeed-4  | filterがposts_no_repliesのとき、リプライを含めない                                                             |
| getAuthorFeed-5  | filterがposts_and_author_threadsのとき、リプライは親とルートがともにアカウント自身の投稿であるものだけを含める |
| getAuthorFeed-6  | filterがposts_with_videoのとき、動画を添付したアカウント自身の投稿だけを返し、リポストは含めない               |
| getAuthorFeed-7  | includePinsがtrueで1ページ目のとき、プロフィールのピン留め投稿を先頭にreasonPin付きで返し、元の位置からは除く  |
| getAuthorFeed-8  | cursorがあるページと、アカウント以外の投稿がピン留めされている場合は、ピン留め投稿を先頭に入れない             |
| getAuthorFeed-9  | filterがposts_and_replies_onlyのとき、投稿とすべてのリプライを返し、リポストは含めない                         |
| getAuthorFeed-10 | 投稿とリポストを新しい順に並べ、cursorを指定するとそれより古いものだけを返す                                   |
