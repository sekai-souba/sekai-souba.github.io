// About the site itself. Anything only the operator can state comes from site.json ("operator", "contact").
// While those are empty the two pages are left out of the published site; a local preview shows them with a marker.
import {text} from './parts.mjs'
import {missing} from '../lib/catalog.mjs'
const slash=d=>d.replaceAll('-','/'),lead=t=>'<p class="lead">'+t+'</p>',out=(url,name)=>'<a href="'+url+'" target="_blank" rel="noopener">'+name+' ↗</a>'
const stamp=at=>at?new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(at)):'—'
const blank=what=>'<p class="warning">【公開前に入力】'+what+'</p>'
const preview=()=>!!process.env.PREVIEW
const table=(head,rows)=>'<div class="scroll"><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([a,...r])=>'<tr><th scope="row">'+a+'</th>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
export const info=[
{path:'about',hint:'できること・表示モードの使い方',name:'当サイトについて',heading:'当サイトについて',title:'当サイトについて｜世界の相場',description:'世界の相場は、株価指数・為替・商品・暗号資産・国債利回りを1画面で見られる無料のサイトです。できること、表示モードの使い方、データの考え方を説明します。',
 related:['interest-rate-gap','calendar','data-sources','update-frequency'],
 body:()=>lead('世界の相場は、世界の市場の動きを1画面で確かめるための無料のサイトです。登録もアプリも要りません。')+
 text('<h2>できること</h2><ul><li>株価指数、為替、金・原油、暗号資産のチャートを並べて見る</li><li>見たい市場だけを選び、並び順、列数、期間を決めて保存する</li><li>世界の6つの証券取引所が開いているか、次に開くまで何時間かを見る</li><li>日米金利差、長短金利差、イールドカーブの推移を見る</li><li>経済指標の発表予定を日本時間で見る</li></ul>'+
 '<h2>表示モード</h2><ul><li><b>標準</b>：すべての市場を分類ごとに表示します。</li><li><b>コンパクト</b>：選んだ市場を、パソコンの1画面に収まる大きさで並べます。</li><li><b>一覧</b>：値、変化率、始値、高値、安値を表で表示します。</li><li><b>お気に入り</b>：チャートの ☆ を押した市場だけを表示します。</li><li><b>全画面</b>：メニューと説明を隠します。Escキーか「全画面を終わる」で戻ります。</li></ul>'+
 '<p>設定はお使いのブラウザに保存されます。ブラウザのデータを消すと初期の状態に戻り、ほかの端末には引き継がれません。</p>'+
 '<h2>データの考え方</h2><ul><li>取引所の指数、先物、CFD、ETFは別のものとして表示し、名前か印で区別します。</li><li>リアルタイム、遅延、1日1回の終値を区別します。</li><li>取得できない値を、ほかの値や推定で埋めません。<a href="/#unsupported">掲載できていないものの一覧</a>があります。</li><li>当サイトが計算した値には「計算値」または「参考」と付けます。</li></ul>'+
 '<h2>しないこと</h2><p>売買の推奨、個別の投資の相談、注文の取り次ぎは行いません。</p>')},
{path:'operator',hint:'運営者・目的',name:'運営者情報',heading:'運営者情報',title:'運営者情報｜世界の相場',description:'世界の相場の運営者、サイトの目的、お問い合わせ先です。',related:['about','contact','privacy'],
 needs:'operator',todo:'運営者情報：site.json の operator に、公開してよい運営者名を入れる（入るまでページは公開されない）',
 body:({config,escape})=>!config.operator&&!preview()?null:(config.operator?'':blank('公開してよい運営者名（屋号やハンドル名でも可）を site.json の operator に入れてください。'))+
 table(['項目','内容'],[['サイト名','世界の相場'],['アドレス','https://sekai-souba.github.io/'],['運営者',config.operator?escape(config.operator):'（未入力）'],['目的','世界の市場の値動きと、公的機関の金利・為替・経済指標の予定を、無料で見やすく提供すること'],['お問い合わせ',config.contact?'<a href="/contact/">お問い合わせのページ</a>':'（未入力）']])+
 text('<p>TradingView、各取引所、各公的機関とは関係のない、独立したサイトです。</p>')},
{path:'contact',hint:'窓口とお答えできる範囲',name:'お問い合わせ',heading:'お問い合わせ',title:'お問い合わせ｜世界の相場',description:'世界の相場へのお問い合わせ方法と、お答えできること・できないことです。',related:['about','data-sources','privacy'],
 needs:'contact',todo:'お問い合わせ：site.json の contact に、フォームのアドレス（https://…）かメールアドレスを入れる（入るまでページは公開されない）',
 body:({config,escape})=>{
  if(!config.contact&&!preview())return null
  const mail=config.contact&&!/^https:/.test(config.contact)
  return (config.contact?lead('表示の誤り、データの権利、掲載の希望などは、下の窓口へお知らせください。')+text('<p>'+(mail?'メール：<a href="mailto:'+escape(config.contact)+'">'+escape(config.contact)+'</a>':'<a href="'+escape(config.contact)+'" target="_blank" rel="noopener">お問い合わせフォームを開く ↗</a>')+'</p>'):blank('お問い合わせの窓口（フォームのアドレスかメールアドレス）を site.json の contact に入れてください。'))+
  text('<h2>知らせていただきたいこと</h2><ul><li>表示の誤り：ページのアドレス、市場の名前、見た日時、端末とブラウザの種類</li><li>データや文章の権利：対象の箇所と、権利をお持ちであることが分かる内容</li></ul><h2>お答えできないこと</h2><p>銘柄の売買の判断、相場の見通し、特定の証券会社の口座や取引については、お答えできません。</p>')}},
{path:'privacy',hint:'保存する設定・外部に送られる情報',name:'プライバシーポリシー',heading:'プライバシーポリシー',title:'プライバシーポリシー｜世界の相場',description:'世界の相場で、閲覧にともなって外部に送られる情報、ブラウザに保存される設定、アクセス解析、広告の扱いを説明します。',related:['terms','data-sources','about'],
 body:({ads,config})=>lead('当サイトは会員登録がなく、氏名やメールアドレスを集める仕組みを持ちません。閲覧にともなって、次の情報が扱われます。')+
 text('<h2>ブラウザに保存するもの</h2><p>表示モード、選んだ市場と並び順、お気に入り、期間、列数などの設定を、お使いのブラウザの保存領域（localStorage）に保存します。当サイトの運営者には送られません。ブラウザの設定から、いつでも消せます。</p>'+
 '<h2>日本株の個別銘柄チャート（Vunelix）</h2><p>日本株チャート一覧では、端末からVunelixのサーバーに接続し、公式ウィジェットを表示します。VunelixにはIPアドレス、サイトのドメイン、ブラウザの種類、表示対象の銘柄コードなどが送られます。描画用ファイルの読み込み時には、配信サービスのjsDelivrにもIPアドレスやサイトのドメインなどが送られます。詳しくは'+out('https://vunelix.com/privacy-policy','Vunelixのプライバシーポリシー')+'をご確認ください。</p>'+
 '<h2>チャートの表示（TradingView）</h2><p>株価指数や為替などのチャートは、TradingView, Inc. の公式ウィジェットです。表示のとき、お使いの端末からTradingViewのサーバーへ直接つながり、IPアドレス、閲覧しているページのアドレス、ブラウザの種類などが送られます。取り扱いは'+out('https://jp.tradingview.com/privacy-policy/','TradingViewのプライバシーポリシー')+'をご覧ください。TradingViewの案内では、ウィジェットはCookieを使わないとされています（2026年12月20日確認）。</p>'+
 '<h2>アクセス数の計測（Cloudflare Web Analytics）</h2><p>閲覧されたページ、参照元のサイト、国、端末やブラウザの種類、表示にかかった時間などを、'+out('https://www.cloudflare.com/web-analytics/','Cloudflare Web Analytics')+'で集計しています。Cookieは使わず、個人を特定する目的では利用しません。結果は、サイトの改善のために運営者だけが見ます。</p>'+
 '<h2>サイトの配信（GitHub Pages）</h2><p>当サイトはGitHub Pagesから配信しています。GitHubは、安全のために閲覧者のIPアドレスを記録しています。詳しくは'+out('https://docs.github.com/ja/site-policy/privacy-policies/github-general-privacy-statement','GitHubのプライバシーに関する声明')+'をご覧ください。</p>'+
 (ads.adsense?'<h2>広告（Google AdSense）</h2><p>'+(ads.enabled?'当サイトは、第三者配信の広告サービス「Google AdSense」を利用して広告を掲載しています。':'当サイトは、第三者配信の広告サービス「Google AdSense」の利用を準備しています。現在、広告は掲載していません。掲載を始めると、次のように情報が扱われます。')+'</p><ul>'+
  '<li>Googleなどの第三者配信事業者が、Cookieを使って、当サイトや他のサイトへの過去のアクセス情報に基づく広告を表示します。</li>'+
  '<li>Googleが広告用のCookieを使うことで、Googleとそのパートナーは、当サイトや他のサイトへのアクセス情報に基づく広告を表示できます。</li>'+
  '<li>広告を表示するとき、お使いの端末からGoogleなどのサーバーへ直接つながり、IPアドレス、閲覧しているページのアドレス、ブラウザの種類、Cookieなどが送られます。</li></ul>'+
  '<p>'+out('https://adssettings.google.com/','Googleの広告設定')+'で、パーソナライズ広告を無効にできます。Google以外の事業者のCookieは、'+out('https://www.aboutads.info/','www.aboutads.info')+'（英語）で無効にできるものがあります。Googleによる情報の扱いは、'+out('https://policies.google.com/technologies/partner-sites?hl=ja','Googleのサービスを使用するサイトやアプリから収集した情報のGoogleによる使用')+'をご覧ください。</p>':
  '<h2>広告</h2><p>'+(ads.enabled?'当サイトは広告を掲載しています。広告の配信会社が、Cookieなどを使うことがあります。':'現在、広告は掲載していません。掲載を始めるときは、配信会社、使われるCookie、止める方法を、先にこのページに記載します。')+'</p>')+
 (config.contact?'<h2>お問い合わせ</h2><p>このページの内容については、<a href="/contact/">お問い合わせのページ</a>からご連絡ください。</p>':'')+
 '<h2>変更</h2><p>扱う情報が変わるときは、このページを書き換えます。最終更新：'+(ads.adsense?'2026年12月22日':'2026年12月20日')+'</p>')},
{path:'disclaimer',hint:'価格の正確さ・投資判断',name:'免責事項',heading:'免責事項',title:'免責事項｜世界の相場',description:'世界の相場に掲載する価格・利回り・予定の正確さ、遅延、投資判断、外部サイトについての免責事項です。',related:['terms','data-sources','update-frequency'],
 body:()=>text('<h2>投資の判断について</h2><p>当サイトは情報の提供を目的としており、特定の金融商品の売買を勧めるものではありません。投資の最終的な判断は、ご自身で行ってください。</p>'+
 '<h2>価格と数値について</h2><ul><li>CFD、ETF、先物の価格は、取引所の指数そのものの値ではありません。</li><li>配信元の都合や通信の状況により、表示の遅れ、停止、誤りが起こることがあります。</li><li>国債利回りや参考レートは、公表後に訂正されることがあります。</li><li>当サイトが計算した値は参考です。取引や契約の基準には使わないでください。</li></ul>'+
 '<h2>市場の開閉と経済指標の予定について</h2><p>取引所や公表元の予定をもとに表示していますが、臨時の休場、発表の延期、時刻の変更が反映されないことがあります。重要な予定は、公表元で確かめてください。</p>'+
 '<h2>損害について</h2><p>当サイトの利用、または利用できなかったことによって生じた損害について、運営者は責任を負いません。ただし、運営者の故意または重大な過失による場合を除きます。</p>'+
 '<h2>外部のサイトについて</h2><p>リンク先のサイトの内容は、それぞれの運営者が責任を負います。</p>')},
{path:'data-sources',hint:'出典・利用条件・加工の内容',name:'データ提供元一覧',heading:'データ提供元一覧',title:'データ提供元一覧｜世界の相場',description:'世界の相場で使うチャート、国債利回り、為替、原油、経済指標の予定の提供元と、利用条件、加工の内容の一覧です。',related:['update-frequency','about','interest-rate-gap'],
 body:({escape})=>lead('チャートの価格はTradingViewとVunelixの公式ウィジェットが直接表示し、当サイトは値を読み取りも保存もしません。国債利回りなどは、公的機関の公表値を取り込んで加工しています。')+
 '<h2>公式ウィジェットで表示するもの</h2>'+table(['内容','配信元','区分'],[['株価指数のCFD、為替、金・銀・原油・穀物など','OANDA','リアルタイム'],['VIX、ドイツ40、ドル指数のCFD','Capital.com','リアルタイム'],['暗号資産','Coinbase','リアルタイム'],['人民元円、メキシコペソ円','ICE（TradingViewの FX_IDC）','リアルタイム'],['日経225先物、TOPIX先物','大阪取引所','遅延'],['CAC40、EURO STOXX 50、IBEX35、ボベスパ、米国のETF','各取引所・指数の算出元','遅延'],['日経平均、DAX、上海総合、ハンセン、台湾加権、SENSEX、FTSE MIB','各取引所・指数の算出元','1日1回の終値'],['日本株の個別銘柄（日足・週足・月足）',out('https://vunelix.com/','Vunelix'),'1日1回更新（平日17:00）。遅延の有無は未確認']])+
 text('<p>チャートの提供：'+out('https://jp.tradingview.com/','TradingView')+'。日次チャートと金利のグラフの描画には、'+out('https://www.tradingview.com/lightweight-charts/','TradingView Lightweight Charts™')+'（Copyright © 2026 TradingView, Inc.、Apache License 2.0）を使っています。</p>')+
 '<h2>当サイトが取り込んで加工するもの</h2>'+table(['内容','出典','条件と加工'],[
  ['日本国債の利回り','出典：財務省「国債金利情報」（'+out('https://www.mof.go.jp/jgbs/reference/interest_rate/index.htm','mof.go.jp')+'）を加工して作成',out('https://www.digital.go.jp/resources/open_data/public_data_license_v1.0','公共データ利用規約 第1.0版')+'。金利差は当サイトの計算'],
  ['米国債の利回り','Source: U.S. Department of the Treasury, '+out('https://home.treasury.gov/resource-center/data-chart-center/interest-rates','Daily Treasury Par Yield Curve Rates')+'、'+out('https://www.federalreserve.gov/releases/h15/','FRB H.15'),'米国政府の公表資料。金利差は当サイトの計算'],
  ['ドイツ国債10年','Source: Deutsche Bundesbank（'+out('https://www.bundesbank.de/en/statistics/money-and-capital-markets/interest-rates-and-yields','上場連邦債の利回り・残存10年')+'）','出典を示せば再利用できる公的統計'],
  ['英国債10年','Source: Bank of England（'+out('https://www.bankofengland.co.uk/boeapps/database/','Database, IUDMNPY')+'）',out('https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/','Open Government Licence v3.0')],
  ['為替の日次の値、ドル指数（参考）、通貨の強弱','Source: European Central Bank（'+out('https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html','ユーロ参考レート')+'）','円換算、ドル指数（参考）、強弱は当サイトの計算。参考レートは情報提供が目的で、取引での利用は勧められていません'],
  ['原油・天然ガスの現物価格','Source: '+out('https://www.eia.gov/','U.S. Energy Information Administration'),'米国政府の公表資料']])+
 text('<p>経済指標の予定の出典は<a href="/calendar/">経済指標カレンダー</a>に、取引所の休場日の出典は<a href="/#timetable">取引時間の表</a>に記載しています。各機関が当サイトを推奨・承認するものではありません。</p>')+
 '<h2>掲載できていないもの</h2>'+table(['項目','理由','代わりに掲載しているもの'],missing.map(([a,b,c])=>[escape(a),escape(b),escape(c)||'なし']))},
{path:'update-frequency',hint:'更新の時刻と取り込み状況',name:'更新頻度一覧',heading:'更新頻度一覧',title:'更新頻度一覧｜世界の相場',description:'世界の相場の各データが、いつ、どの間隔で更新されるかの一覧と、公的機関のデータの最新の取り込み状況です。',related:['data-sources','about','calendar'],
 body:({data,status,calendar,hours})=>lead('「リアルタイム」は配信元から届くと動き、「遅延」と「終値」は取引所の規則に従います。')+
 table(['表示','更新','備考'],[['CFD・為替・商品','平日はほぼ一日中、自動で更新','土日と、配信元の休止時間は動きません'],['暗号資産','24時間、自動で更新','土日も動きます'],['先物・ETF・一部の指数','取引時間中に更新（遅延あり）','遅れの長さは取引所により異なり、10～20分程度が一般的です'],['日経平均、DAXなどの終値','取引終了後に1日1回','1日と1か月のチャートには対応していません'],['<a href="/stock-charts/">日本株の個別銘柄チャート</a>','1日1回（平日17:00、日本時間）','開いたままのページは17:00に取り直します。新しく開いたときは、その時点のデータを表示します。遅延の有無と当日足の確定時刻は未確認です'],['国債利回り・為替の日次の値','0:43ごろ、9:53ごろ、17:17ごろに取り込み','公表元の休日は増えません。混雑により遅れることがあります'],['原油・天然ガスの現物','米EIAの公表後、上の時刻に取り込み','週1回まとめて公表されます'],['経済指標の予定','上の時刻に公式の日程を読み取り','米労働統計局、ISM、総務省の分は手作業で確認'],['取引所の休場日','年に1回以上、手作業で確認','確認日 '+slash(hours.checked)]])+
 '<h2>公的機関のデータの取り込み状況</h2>'+table(['データ','最新の基準日','最後に取り込めた日時','状態'],[['jgb','日本国債'],['treasury','米国債'],['bill','米国債3か月'],['de10','ドイツ国債10年'],['gb10','英国債10年'],['fx','為替（ECB）'],['wti','WTI原油'],['brent','ブレント原油'],['natgas','天然ガス']].map(([k,n])=>[n,slash(Object.keys(data[k].rows).at(-1)),stamp(status[k]?.at),data[k].failed?'最新の取り込みに失敗・保存した値を表示':'正常']).concat([['経済指標の予定',slash(Object.values(calendar.checked).filter(Boolean).sort().at(-1)),'—',calendar.failed.length?calendar.failed.join('、')+'の読み取りに失敗・保存した日程を表示':'正常']]))},
{path:'advertising',hint:'掲載状況と決まり',name:'広告掲載について',heading:'広告掲載について',title:'広告掲載について｜世界の相場',description:'世界の相場の広告の掲載状況と、掲載する場合の決まりです。',related:['privacy','about'],
 body:({ads,config})=>lead(ads.enabled?'当サイトは広告を掲載しています。':'現在、当サイトに広告は掲載していません。')+
 text('<h2>掲載する場合の決まり</h2><ul><li>広告には「'+ads.label+'」と表示し、記事やチャートと区別します。</li>'+(ads.tradingview?'<li>TradingViewのチャートがあるページでは、広告をページの端だけに置き、チャートの間には入れません。</li>':'<li>TradingViewのチャートがあるページには、広告を掲載しません。</li>')+'<li>チャートや操作ボタンに重ねる広告、ポップアップ、画面全体をおおう広告は使いません。</li><li>広告を自動で読み込み直しません。</li><li>全画面の表示中は、広告を出しません。</li><li>市場の表示や解説の内容は、広告主の都合で変えません。</li></ul>'+
 (config.contact?'<p>掲載についてのご相談は、<a href="/contact/">お問い合わせのページ</a>からご連絡ください。</p>':'<p>広告の募集は行っていません。</p>'))},
{path:'terms',hint:'引用・リンク・禁止すること',name:'利用規約',heading:'利用規約',title:'利用規約｜世界の相場',description:'世界の相場を利用するときの条件、引用とリンク、禁止すること、内容の変更についての決まりです。',related:['disclaimer','privacy','data-sources'],
 todo:'利用規約と免責事項：運営者本人が読んで、内容に同意できるか確かめる（法律の専門家の確認は受けていない）',
 body:()=>lead('当サイトを閲覧した時点で、次の条件に同意したものとします。')+
 text('<h2>利用できる範囲</h2><p>個人でも会社でも、無料で閲覧できます。当サイトへのリンクは自由で、連絡は要りません。</p>'+
 '<h2>引用と再利用</h2><ul><li>当サイトの文章と、当サイトが作成したグラフは、出典として「世界の相場」とアドレスを書けば、必要な範囲で引用できます。</li><li>TradingViewのウィジェットが表示する価格やチャートは、TradingViewと配信元の条件に従ってください。当サイトから再利用を許可することはできません。</li><li>公的機関のデータは、それぞれの公表元の条件に従ってください。<a href="/data-sources/">提供元の一覧</a></li></ul>'+
 '<h2>禁止すること</h2><ul><li>プログラムで短時間に何度も読み込むなど、サイトの運営を妨げること</li><li>当サイトの内容を、自分が作成したものとして公開すること</li><li>当サイトを、運営者や各機関と関係があるように見せて使うこと</li></ul>'+
 '<h2>変更と終了</h2><p>内容の変更、一時的な停止、終了を、予告なく行うことがあります。規約を変えたときは、このページを書き換えた時点から新しい内容が適用されます。</p><h2>責任の範囲</h2><p><a href="/disclaimer/">免責事項</a>をご覧ください。</p><p>最終更新：2026年12月20日</p>')}
].map(p=>({edited:'2026-12-20',...p}))
