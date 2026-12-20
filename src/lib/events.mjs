// The economic releases on this site. Stars are this site's own scale, explained on the calendar page:
// 3 = a policy decision, the chair's or governor's press conference, or the headline jobs, prices and growth figures; 2 = a figure that leads or completes those; 1 = the rest.
export const releases={
 // key: [title, country, stars, source]
 nfp:['米雇用統計','米国',3,'BLS'],uscpi:['米消費者物価指数 CPI','米国',3,'BLS'],usppi:['米生産者物価指数 PPI','米国',2,'BLS'],jolts:['米求人・労働異動調査 JOLTS','米国',1,'BLS'],
 earnings:['米実質賃金','米国',1,'BLS'],importprice:['米輸出入物価指数','米国',1,'BLS'],eci:['米雇用コスト指数','米国',2,'BLS'],
 usgdp:['米GDP','米国',3,'BEA'],pce:['米個人所得・個人消費支出 PCE','米国',3,'BEA'],trade:['米貿易収支','米国',1,'BEA'],
 retail:['米小売売上高','米国',2,'米国勢調査局'],ismm:['ISM製造業景況指数','米国',2,'ISM'],isms:['ISM非製造業（サービス業）景況指数','米国',2,'ISM'],
 fomc:['FOMC 政策金利の発表','米国',3,'FRB'],fedpress:['FRB議長の記者会見','米国',3,'FRB'],
 boj:['日銀金融政策決定会合の結果','日本',3,'日本銀行'],bojpress:['日銀総裁の記者会見','日本',3,'日本銀行'],tankan:['日銀短観','日本',2,'日本銀行'],
 jpcpi:['全国消費者物価指数 CPI','日本',3,'総務省'],tokyocpi:['東京都区部消費者物価指数（速報）','日本',2,'総務省'],jpgdp:['日本GDP','日本',3,'内閣府'],
 ecb:['ECB 政策金利の発表','欧州',3,'ECB'],ecbpress:['ECB総裁の記者会見','欧州',2,'ECB'],boe:['英国 政策金利の発表','英国',3,'英イングランド銀行']
}
export const links={BLS:'https://www.bls.gov/schedule/',BEA:'https://www.bea.gov/news/schedule','米国勢調査局':'https://www.census.gov/economic-indicators/calendar-listview.html',ISM:'https://www.ismworld.org/supply-management-news-and-reports/reports/rob-report-calendar/',
 FRB:'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm','日本銀行':'https://www.boj.or.jp/mopo/mpmsche_minu/index.htm','総務省':'https://www.stat.go.jp/data/cpi/','内閣府':'https://www.esri.cao.go.jp/jp/sna/kouhyou/kouhyou_top.html',
 ECB:'https://www.ecb.europa.eu/press/calendars/mgcgc/html/index.en.html','英イングランド銀行':'https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates'}
export const countries=['日本','米国','欧州','英国']
// [stamp in Japan time, key, note, 'about'] → what the pages show. "about" marks a time the source does not fix.
export function expand([stamp,key,note='',about='']){
 const [title,country,stars,source]=releases[key]
 return {at:Date.parse(stamp+':00+09:00'),day:stamp.slice(0,10),time:stamp.slice(11),about:!!about,title:title+(note?'（'+note+'）':''),key,country,stars,source,link:links[source]}
}
const day=ms=>new Date(ms+9*36e5).toISOString().slice(0,10),plus=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10)
export const periods=[['all','すべて'],['today','本日'],['tomorrow','明日'],['week','今週'],['next','来週']]
// Weeks run from Monday to Sunday, Japan time.
export function within(e,period,now){
 const today=day(now),monday=plus(today,-((new Date(today).getUTCDay()+6)%7))
 return period==='today'?e.day===today:period==='tomorrow'?e.day===plus(today,1):period==='week'?e.day>=monday&&e.day<plus(monday,7):period==='next'?e.day>=plus(monday,7)&&e.day<plus(monday,14):true
}
