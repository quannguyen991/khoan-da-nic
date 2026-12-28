'use strict';
/**
 * ══════ TIN NHẮN TIẾNG NƯỚC NGOÀI — 28/12/2026 (rule 3.7.0) ══════
 *
 * Người dùng: "tăng cường thêm bộ nhận diện cho tin nhắn nước ngoài". Trước đó bộ luật chỉ biết tiếng Việt và tiếng Anh:
 * tin Trung, Hàn, Nhật… không có AI thì ra "Chưa thấy dấu hiệu rủi ro" mà KHÔNG hề nói là máy không đọc được tiếng đó.
 * Đúng dạng lỗi §4.3.
 *
 * Mỗi thứ tiếng là một bảng Ý (`TIENG`). Cách ghép ý thành tín hiệu viết MỘT lần ở `GHEP`, dùng chung cho mọi tiếng:
 * thêm tiếng mới thì chỉ thêm bảng. Kết quả chỉ THÊM tín hiệu vào lượt của bộ luật, không bớt gì (§4.2).
 *
 * `canh` (dặn đừng đưa mã, bài cảnh báo) chỉ làm các phép ghép ở ĐÂY không nổ khi trong tin không có lời đòi nào;
 * nó không tắt tín hiệu nào của gói tiếng Việt, tiếng Anh, và không hạ mức (§12).
 */

const boDauLatin = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
/** Chữ Latin cần mép từ; chữ Hán, Kana, Hangul, Thái, Khmer viết liền nên không. */
const L = (s) => new RegExp('(?<![a-z0-9])(?:' + s + ')(?![a-z0-9])', 'g');
const K = (s) => new RegExp('(?<![а-яё])(?:' + s + ')', 'g');   // tiếng Nga biến đuôi từ, chỉ chặn mép trái
const T = (s) => new RegExp('(?:' + s + ')', 'g');

const TIENG = {
  zh: {
    khoa: T('拘捕|通缉|停电|停水|断网|中毒|感染|冻结|凍結|停用|封锁|封鎖|锁定|鎖定|异常|異常|限制使用|失效|过期|逾期|停机|注销|暂停'),
    nganHang: T('银行|銀行|账户|帳戶|账号|帳號|信用卡|银行卡|支付宝|微信支付|储蓄卡'),
    coQuan: T('经侦|支队|警号|公检法|反洗钱|卫健委|医保局|社保|公安|警方|警察|检察|檢察|法院|海关|海關|税务局|稅務局|大使馆|大使館|领事馆|社保局|出入境|通信管理局|通缉|洗钱|洗錢|涉嫌|涉案'),
    chuyen: T('多出来的.{0,8}转|转回|匯到|汇过来|转一下|垫一下|周转|打给我|打过来|先匯|借一点|转账|轉帳|转给|转到|转入|转我|汇款|匯款|汇到|打款|打钱|打到|付款|支付|缴纳|繳納|缴费|垫付|充值|先交|先付|借我|借给我|交\\s*\\d|转\\s*\\d'),
    ma: T('验证码|驗證碼|校验码|动态码|短信码|確認碼|激活码'),
    dua: T('发给|发我|發給|發我|告诉|告訴|提供|报给|念给|转发|截图给|发过来|回复给|填写|输入'),
    link: T('填写(?:地址|信息)|加我|加line|加微信|加qq|点击|點擊|点开|点此|點此|链接|連結|鏈接|网址|登录|登錄|扫码|掃碼|二维码'),
    kien: T('包裹|快递|快遞|快件|物流|派送|配送'),
    phi: T('运费|運費|手续费|手續費|保证金|保證金|押金|关税|關稅|工本费|会员费|服务费|定金|订金|税费|补缴|罚款|罰款|解冻费'),
    soMoi: T('私人号|私人號|手機(?:掉|摔|不見)|手机(?:掉|摔)|同事的(?:电话|電話|手机)|朋友的(?:电话|手机)|新号|新號|换号|換號|手机坏|手機壞|手机丢|新的号码|手机进水|换了手机|换了号码|旧号'),
    nha: T('媽[,，]|妈[,，]|爸[,，]|闺女|儿子|妈妈|媽媽|爸爸|妈，|爸，|爷爷|奶奶|外婆|老妈|老爸'),
    viec: T('代购|打字|宝妈|学生党|一天\d+|兼职|兼職|刷单|刷單|招聘|日结|日結|点赞|在家工作|任务单|做任务|佣金'),
    dauTu: T('飆股|飙股|漲停|涨停|跟单|跟單|月獲利|月获利|老师.{0,6}群|老師|分红|合約|合约|開戶|开户|投资|投資|炒股|股票群|荐股|内幕|老师带|稳赚|穩賺|保本|高收益|收益率|虚拟币|虛擬貨幣|比特币|数字货币|理财|翻倍'),
    thuong: T('福利|名额|名額|补贴|津贴|中奖|中獎|恭喜|获奖|獲獎|大奖|幸运|免费领|領取|领取|红包'),
    theQua: T('礼品卡|禮品卡|购物卡|充值卡|点卡|苹果卡|卡密|刮开'),
    dieuKhien: T('屏幕共享|共享屏幕|螢幕分享|远程|遠端|下载(?:这个|此|安装)?(?:软件|app|应用|程序)|安装(?:包|软件|app|应用)|anydesk|teamviewer|向日葵'),
    anToan: T('安全账户|安全帳戶|安全账号|监管账户|監管帳戶|核查账户|指定账户|资金清查'),
    biMat: T('家里人也不能|没人的(?:房间|地方)|一个人|不要打(?:电话|電話)|先不要打|别打电话|不要告诉|别告诉|不要告訴|別告訴|保密|不要跟.{0,6}说|别跟.{0,6}说|不能告诉|不要挂|别挂'),
    gap: T('立即|马上|馬上|尽快|盡快|赶紧|急用|今天内|小时内|小時內|今晚|最后'),
    vay: T('贷款|貸款|无抵押|秒批|放款|额度|借款'),
    hoan: T('赔付|赔给|补偿|备用金|理赔款|三倍赔|退款|理赔|理賠|赔偿|退税|退稅|退还'),
    yeu: T('亲爱的|親愛的|宝贝|军医|维和|想你|老婆|老公|缘分'),
    matKhau: T('密码|密碼|卡号|卡號|cvv|有效期|身份证(?:照|号|正反)|身份證'),
    canh: T('请勿|請勿|切勿|勿告|勿将|勿將|不要向|谨防|謹防|警惕|提高警觉|任何人索要|不会(?:通过|要求|索要)|不會(?:要求|索取)|没有所谓|非本人操作|如非本人|(?:立即|请|先)?挂断|掛斷|96110|165'),
    rieng: T('视频|視訊|加我|qq|微信|会议软件|笔录|筆錄'),
    toiLay: T('上门(?:取|收)|派人(?:去|来)?(?:取|拿|收)|会有人(?:去|来)(?:取|拿)'),
    hoTro: T('病毒|中毒|客服工程师|技术支持'),
    goiTenLua: T('反诈|反詐|诈骗|詐騙|骗子|騙子|防骗'),
    moiChao: T('加错|发错|打错|认错人|不好意思.{0,8}错|交个朋友|缘分'),
  },
  ko: {
    khoa: T('보류|불일치|반송|감염|바이러스|해킹|영장|정지|동결|차단|제한|잠금|이용이 중지|만료|연체|미납|해지'),
    nganHang: T('은행|계좌|카드|통장|신용카드'),
    coQuan: T('수사|수사팀|중앙지검|지검|구청|주민센터|국민연금|건강검진|범칙금|경찰|검찰|검사|수사관|법원|국세청|금융감독원|금감원|세관|관세청|건강보험|출석|구속|명의도용|대포통장'),
    chuyen: T('상환|현금으로|이체해|계좌로|넣어|부탁해|송금|입금|이체|보내줘|보내 줘|보내주|부쳐|결제해|내야|납부|빌려|대신 내|먼저 내'),
    ma: T('인증번호|인증 번호|인증코드|확인코드|승인번호'),
    dua: T('알려|보내|불러|전달|말해|캡처|입력'),
    link: T('수정|안내|확인|조회|문의|신청|클릭|링크|접속|눌러|주소로|로그인|아래 주소|확인하기'),
    kien: T('도로명|주소지|배달|택배|배송|소포|우편물|등기'),
    phi: T('먼저 상환|선납|공증비|인지세|중개비|수수료|보증금|예치금|선입금|관세|배송비|통관비|가입비|벌금|과태료|범칙금|공탁금|세금 먼저'),
    soMoi: T('폰이? ?(?:고장|깨|망가|잃어)|핸드폰이? ?(?:고장|깨|망가|잃어)|휴대폰이? ?(?:고장|깨|망가|잃어)|액정|새 번호|번호 바뀌|번호가 바뀌|임시 ?폰|친구 폰|이 번호로'),
    nha: T('엄마|아빠|할머니|할아버지|아들|딸'),
    viec: T('부업|재택|알바|일당|단순 ?업무|리뷰 ?(?:작성|이벤트)|구매 ?대행|당일 ?지급'),
    dauTu: T('상한가|추천주|종목|세력|매집|손실.{0,6}보상|전액 ?보상|주식|투자|주식 ?리딩|리딩방|수익률|원금 ?보장|코인|급등주|상장|고수익'),
    thuong: T('선정|무료|선착순|혜택|지원금|대상자|당첨|축하|경품|사은품|무료 ?증정'),
    theQua: T('상품권|기프트 ?카드|구글 ?(?:기프트|플레이)|문화상품권|핀번호'),
    dieuKhien: T('원격|화면 ?공유|앱을? ?(?:설치|깔아|다운)|설치 ?파일|팀뷰어|애니데스크|apk'),
    anToan: T('안전 ?계좌|국가 ?계좌|보호 ?계좌|지정 ?계좌|안전한 계좌'),
    biMat: T('말하지 ?마|비밀|알리지 ?마|아무에게도|전화 ?끊지|끊지 ?마'),
    gap: T('오늘 ?오전|즉시|선착순|서둘|급해|급하게|즉시|지금 ?바로|빨리|오늘 ?(?:안|까지|중)|당장|시간 ?내'),
    vay: T('대환대출|정부지원|대출|저금리|한도|무담보|대환'),
    hoan: T('환불|환급|보상금|피해금'),
    yeu: T('자기야|여보|사랑|군의관|파병|보고 싶'),
    matKhau: T('비밀번호|카드번호|cvc|cvv|신분증|주민등록|보안카드|유효기간'),
    canh: T('마세요|마십시오|주의하|주의 바|타인에게|본인이 아닌|절대|요구하지 않|끊으|신고하|112에|118'),
    thuTuc: T('부고|별세|장례식|청첩장|결혼식|돌잔치'),
    rieng: T('영상통화|카톡|텔레그램|혼자|조용한 곳|모텔'),
    toiLay: T('직원에게 ?현금|현금으로 ?(?:전달|건네)|직접 ?(?:수거|받으러)'),
    hoTro: T('바이러스|고객센터.{0,8}전화|해킹'),
    goiTenLua: T('보이스피싱|스미싱|사기 ?(?:예방|주의|문자)|사칭'),
    moiChao: T('잘못 ?(?:보냈|저장)|번호를 잘못|친구 ?(?:해요|할까|추가)|인연'),
  },
  ja: {
    khoa: T('感染|ウイルス|トロイの木馬|偽造|クビ|逮捕状|マネーロンダリング|悪用|支払期限|お支払い方法に問題|停止|凍結|制限|ロック|無効|失効|未納|滞納|差し押さえ|差押|期限切れ|不正(?:利用|ログイン|アクセス)|異常'),
    nganHang: T('銀行|口座|カード|キャッシュカード|クレジット'),
    coQuan: T('警視庁|捜査二課|捜査員|保険課|銀行協会|年金|検事|区役所|電力|ntt|警察|検察|刑事|裁判所|税務署|国税|市役所|年金事務所|総務省|税関|入管|逮捕|捜査|容疑'),
    chuyen: T('用意し|払え|渡して|お金を(?:貸|用意|送)|現金|振込|振り込|送金|入金|支払|お支払|払って|送って(?:ほしい|くれ)|立て替え|貸して|課金|チャージ'),
    ma: T('認証番号|認証コード|確認コード|暗証コード|ワンタイム|sms.{0,4}番号|\\d ?桁の(?:番号|数字|コード)'),
    dua: T('教えて|送って|転送|お伝え|スクショ|入力|返信'),
    link: T('友だち追加|lineで|ご確認ください|シグナル|テレグラム|atm|クリック|リンク|こちらから|下記(?:より|url|から)|url|アクセス|ログイン|確認はこちら|タップ'),
    kien: T('持ち帰り|荷物|宅配|お届け|配達|配送|再配達|不在'),
    phi: T('ライセンス料|サポート料|解約料|延滞|手数料|保証金|登録料|関税|送料|前払い|供託金|違約金|罰金|反則金|預り金|会費'),
    soMoi: T('風邪.{0,10}声|声(?:が|も)?(?:変|おかし)|鞄.{0,12}(?:忘|なく)|(?:携帯|スマホ|電話)(?:が|を)?(?:壊れ|なくし|落とし|水没|変え|変わ)|番号(?:が|を)?(?:変わ|変え)|新しい番号'),
    nha: T('母さん|俺だ|俺、|オレ|お母さん|お父さん|おばあちゃん|おじいちゃん|母さん|父さん|ママ|俺だけど|オレだけど|私だけど|息子|孫'),
    viec: T('日給|ホワイト案件|即日手渡し|経験不問|受け取って(?:渡|運)|案件|副業|在宅|高収入|即日払い|日払い|簡単な(?:作業|仕事|お仕事)|いいねを押す|スキマ時間|高額バイト|荷物を受け取るだけ'),
    dauTu: T('勉強会|銘柄|勝率|投資家|推奨銘柄|元手|投資|必ず儲|絶対儲|元本保証|利益率|仮想通貨|ビットコイン|fx|株.{0,6}(?:グループ|情報)|配当|倍になる'),
    thuong: T('ご招待|先着|無料|当選|おめでとう|プレゼント|懸賞|無料で(?:差し上げ|もらえ)|当たりました'),
    theQua: T('ギフトカード|ギフト券|プリペイドカード|itunesカード|電子マネー|番号を(?:写真|撮)|アマゾンカード|コンビニで.{0,12}(?:カード|購入)'),
    dieuKhien: T('遠隔|画面共有|アプリを(?:インストール|入れ|ダウンロード)|anydesk|teamviewer|サポートセンター.{0,12}電話'),
    anToan: T('安全な口座|安全口座|保護口座|指定(?:の)?口座|国の口座|捜査用口座'),
    biMat: T('一人になれる|一人で|周りに|電源を切らず|電話はつないだまま|誰にも言わ|内緒|秘密|家族に(?:は)?(?:言わ|話さ)|口外|電話を切らない'),
    gap: T('本日まで|今日中|締切|後で|至急|今すぐ|すぐに|本日中|今日中|急いで|時間以内|直ちに|今日の'),
    vay: T('融資|審査なし|借入|即日融資|ブラックok'),
    hoan: T('過払い|医療費.{0,8}(?:戻|還)|返金|還付金|還付|払い戻し|補償金'),
    yeu: T('愛してる|会いたい|軍医|運命|あなただけ|結婚'),
    matKhau: T('暗証番号|パスワード|カード番号|セキュリティコード|キャッシュカード.{0,10}(?:預か|渡)|身分証|マイナンバー'),
    canh: T('教えないで|伝えないで|ご注意|注意してください|他人に|心当たりがない|絶対に|お客様が操作していない|求めることはあり|お聞きすることはあり|電話を切って|相談し|#9110|188'),
    moiChao: T('間違えて送|間違えて(?:連絡|登録)|何かのご縁|ご縁ですね|lineで(?:少し)?お話し|はじめまして'),
    rieng: T('line(?:の)?ビデオ|ビデオ通話|事情聴取|line|atm|キャッシュカード'),
    toiLay: T('取りに(?:行|伺|来)|ご自宅(?:へ|に)伺|封筒に入れ|受け取りに(?:行|伺)|交換します'),
    hoTro: T('トロイの木馬|ウイルス|感染|サポートセンター'),
    goiTenLua: T('詐欺|闇バイト'),
  },
  th: {
    khoa: T('ตีกลับ|ไม่ครบ|ไวรัส|ถูกแฮก|เสียสิทธิ์|ระงับ|อายัด|ล็อก|ถูกปิด|ผิดปกติ|หมดอายุ|ค้างชำระ|ตัดไฟ|ตัดน้ำ|ยกเลิกบัญชี'),
    nganHang: T('ธนาคาร|บัญชี|บัตรเครดิต|บัตร'),
    coQuan: T('เจ้าหน้าที่|สภ\.|กองปราบ|ไซเบอร์|ปปส|กสทช|ตำรวจ|อัยการ|ศาล|สรรพากร|ศุลกากร|ปปง|กรมที่ดิน|ดีเอสไอ|หมายจับ|หมายเรียก|ฟอกเงิน|คดี|การไฟฟ้า|ประกันสังคม|กรมบัญชีกลาง'),
    chuyen: T('สำรองเงิน|เงินสด|ช่วยโอน|โอน|จ่าย|ชำระ|ส่งเงิน|ยืมเงิน|ขอยืม|เติมเงิน|ฝากเงิน|สำรองจ่าย'),
    ma: T('otp|รหัสยืนยัน|รหัส ?\\d ?หลัก|รหัสที่ส่ง|เลข ?\\d ?หลัก'),
    dua: T('ส่งมา|ส่งให้|ส่งกลับ|บอก|แจ้ง|อ่านให้|แคป|กรอก|ขอรหัส'),
    link: T('คลิก|ลิงก์|ลิ้งค์|ลิงค์|กดที่|กดเลย|เข้าสู่ระบบ|แอดไลน์|เพิ่มเพื่อน|สแกน'),
    kien: T('พัสดุ|จัดส่ง|ขนส่ง|ไปรษณีย์'),
    phi: T('ค่าจัดส่ง|ค่าทำบัญชี|ค่าดำเนิน|ค่าธรรมเนียม|ค่ามัดจำ|มัดจำ|ค่าประกัน|เงินประกัน|ค่าภาษี|ค่าส่ง|ค่าดำเนินการ|ค่าปรับ|ค่าสมัคร|ค่าปลดล็อก|ค่าขนส่ง'),
    soMoi: T('เบอร์นี้แทน|ใช้เบอร์เพื่อน|เบอร์ใหม่|เปลี่ยนเบอร์|โทรศัพท์(?:พัง|เสีย|หาย)|มือถือ(?:พัง|เสีย|หาย)|เมมเบอร์|จำ.{0,10}ได้ไหม|เครื่องเก่า'),
    nha: T('แม่|พ่อ|ยาย|ตา(?=[ ,])|ย่า|ลูก|หลาน'),
    viec: T('งานออนไลน์|งานพิเศษ|รายได้เสริม|ทำที่บ้าน|กดไลก์|กดไลค์|รับสมัคร|แพ็คของ|รายได้.{0,12}ต่อวัน|วันละ'),
    dauTu: T('ลงทุน|หุ้น|กำไร|คริปโต|ผลตอบแทน|การันตี|เทรด|ปันผล|ทองคำออนไลน์'),
    thuong: T('เสียดาย|สิทธิพิเศษ|โปรพิเศษ|ยินดีด้วย|ได้รับรางวัล|ถูกรางวัล|โชคดี|ของรางวัล|ได้รับสิทธิ์|รับฟรี'),
    theQua: T('บัตรของขวัญ|บัตรเติมเงิน|กิฟต์การ์ด|รหัสบัตร|ขูด'),
    dieuKhien: T('หน้าจอ(?:ขึ้น|ค้าง|กำลัง)|กำลังทำรายการให้|รีโมท|แชร์หน้าจอ|ติดตั้งแอป|ดาวน์โหลดแอป|โหลดแอป|anydesk|teamviewer|apk'),
    anToan: T('บัญชีปลอดภัย|บัญชีกลาง|บัญชีที่ปลอดภัย|ตรวจสอบเส้นทางการเงิน|บัญชีของเจ้าหน้าที่'),
    biMat: T('ห้ามปิดเครื่อง|ห้ามแตะ|อย่าปิดเครื่อง|อยู่คนเดียว|ห้ามบอก|อย่าบอก|ความลับ|ห้ามวางสาย|อย่าวางสาย|ไม่ต้องบอก'),
    gap: T('ด่วน|ทันที|ภายใน|วันนี้|ตอนนี้|รีบ|เดี๋ยวนี้'),
    vay: T('กู้|สินเชื่อ|เงินด่วน|อนุมัติ|ไม่เช็ค(?:เครดิต|บูโร)|วงเงิน'),
    hoan: T('คืนเงิน|เงินคืน|ขอคืน|คืนภาษี|เงินชดเชย'),
    yeu: T('ที่รัก|รักคุณ|ทหาร|คิดถึง|แต่งงาน'),
    matKhau: T('รหัสผ่าน|รหัส ?pin|เลขบัตร|เลขหลังบัตร|cvv|บัตรประชาชน|สแกนใบหน้า|พาสเวิร์ด'),
    canh: T('ห้ามเปิดเผย|อย่าเปิดเผย|ห้ามแจ้ง|อย่าหลงเชื่อ|ระวัง|ไม่มีนโยบาย|ไม่มีหน่วยงานใด|หากไม่ได้ทำรายการ|เตือนภัย|ห้ามบอกรหัส|อย่าบอกรหัส|ไม่ควรบอกรหัส|ให้วางสาย|กด(?:วาง)?สายทันที|โทร ?1441|โทรแจ้ง'),
    moiChao: T('ทักผิด|ขอโทษที่ทักผิด|อยากรู้จัก|คุยกันได้ไหม'),
    rieng: T('วิดีโอคอล|ไลน์|line|อยู่คนเดียว|หาที่เงียบ'),
    toiLay: T('ไปรับ(?:เงิน|บัตร|ที่บ้าน)|ส่งคนไป|มารับเงิน'),
    hoTro: T('ไวรัส|หน้าจอ(?:ขึ้น|ค้าง)|ห้ามปิดเครื่อง|ห้ามแตะ'),
    goiTenLua: T('มิจฉาชีพ|เตือนภัย|แก๊งคอลเซ็นเตอร์|หลอกลวง'),
  },
  km: {
    khoa: T('លួចលុយ|គ្រោះថ្នាក់|មេរោគ|ហេគ|ផ្អាក|បិទគណនី|ត្រូវបានបិទ|បង្កក|ចាក់សោ|ផុតកំណត់|មិនប្រក្រតី|កាត់ផ្ដាច់|កាត់ភ្លើង'),
    nganHang: T('ធនាគារ|គណនី|កាត'),
    coQuan: T('ប៉ូលិស|នគរបាល|តុលាការ|គយ|ពន្ធដារ|អយ្យការ|ចាប់ខ្លួន|សំណុំរឿង|លាងលុយ|ដីកា'),
    chuyen: T('ត្រូវការ ?(?:\d|[០-៩])|ទិញសំបុត្រ|ដាក់ ?(?:\d|[០-៩])|ជាមុន|ផ្ទេរ|វេរ|បង់|ផ្ញើលុយ|ផ្ញើប្រាក់|ខ្ចី|ដាក់ប្រាក់|ដាក់លុយ|កក់|ទូទាត់'),
    ma: T('លេខកូដ|កូដ|otp|លេខសម្ងាត់ ?\\d'),
    dua: T('ផ្ញើ(?:មក|ឱ្យ|អោយ|កូដ|លេខ)|ប្រាប់|អាន|ថតអេក្រង់|បំពេញ|បញ្ចូល'),
    link: T('telegram|តេឡេក្រាម|wing|ចុច|តំណ|លីង|link|ស្កេន|ចូលមើល'),
    kien: T('ដឹក|កញ្ចប់|អីវ៉ាន់|ដឹកជញ្ជូន|ទំនិញ|បញ្ញើ'),
    phi: T('ថ្លៃឯកសារ|សេវារដ្ឋបាល|បង់សេវា|ថ្លៃដាក់ពាក្យ|ថ្លៃសេវា|ប្រាក់កក់|ថ្លៃដឹក|ថ្លៃពន្ធ|កម្រៃសេវា|ពិន័យ|ថ្លៃធានា|ថ្លៃចុះឈ្មោះ|ថ្លៃ(?:រដ្ឋបាល|បើក|ដោះ)'),
    soMoi: T('បាត់ទូរសព្ទ|លេខមិត្តភក្តិ|លេខថ្មី|ប្តូរលេខ|ប្ដូរលេខ|ទូរស័ព្ទ(?:ខូច|បាត់|ធ្លាក់|កូន)'),
    nha: T('ម៉ាក់|ប៉ា|ម្តាយ|ម្ដាយ|ឪពុក|លោកយាយ|លោកតា|ម៉ែ|កូន'),
    viec: T('ធ្វើការតាមអនឡាញ|អនឡាញ|ចុច ?like|នៅផ្ទះ|ត្រូវការបុគ្គលិក|បទពិសោធន៍|ការងារ(?:អនឡាញ|ក្រៅម៉ោង|ងាយ)|ក្រៅម៉ោង|ធ្វើការនៅផ្ទះ|ចំណូលបន្ថែម|ចុច ?like|ប្រាក់ខែ|ជ្រើសរើស'),
    dauTu: T('លុយឌីជីថល|មិនខាត|ក្រុម vip|វិនិយោគ|បាន ?(?:\d|[០-៩])+\$|វិនិយោគ|ចំណេញ|គ្រីបតូ|ភាគហ៊ុន|ធានា.{0,14}(?:ចំណេញ|ប្រាក់)|ទទួលបានមកវិញ|ការប្រាក់'),
    thuong: T('សូមអបអរ|ឈ្នះម៉ូតូ|រង្វាន់|អបអរសាទរ|រង្វាន់|ឈ្នះ|សំណាង|ឥតគិតថ្លៃ'),
    theQua: T('កាតកាដូ|កាតទូរស័ព្ទ|កាតទឹកប្រាក់|កោស'),
    dieuKhien: T('ដំឡើង|ទាញយក|ចែករំលែកអេក្រង់|anydesk|teamviewer|apk|បញ្ជាពីចម្ងាយ'),
    anToan: T('គណនីការពារ|គណនីបណ្តោះអាសន្ន|គណនីសុវត្ថិភាព|គណនីមានសុវត្ថិភាព|គណនីរបស់(?:ប៉ូលិស|នគរបាល|តុលាការ)'),
    biMat: T('កុំប្រាប់|សម្ងាត់|កុំឱ្យ.{0,12}ដឹង|កុំបិទទូរស័ព្ទ|កុំដាក់ទូរស័ព្ទ'),
    gap: T('បន្ទាន់|ភ្លាម|ឥឡូវ|ថ្ងៃនេះ|ក្នុងរយៈពេល|ប្រញាប់|មុនម៉ោង'),
    vay: T('ប្រាក់កម្ចីរហ័ស|ការប្រាក់ទាប|កម្ចី|ប្រាក់កម្ចី|ខ្ចីលុយរហ័ស|មិនត្រូវការទ្រព្យ'),
    hoan: T('ប្រគល់វិញ|សងប្រាក់|ប្រាក់សង|សំណង|បង្វិលសង'),
    yeu: T('រៀបការ|អូន|បង(?:ជា|ប្រើ)|នៅលើសមុទ្រ|សម្លាញ់|អូនសម្លាញ់|ស្រលាញ់|នឹក|ទាហាន'),
    matKhau: T('ពាក្យសម្ងាត់|លេខសម្ងាត់|pin|អត្តសញ្ញាណប័ណ្ណ|លេខកាត'),
    canh: T('កុំប្រាប់លេខ|កុំប្រាប់កូដ|កុំប្រាប់ otp|កុំផ្ដល់|កុំផ្តល់|កុំចែករំលែក|ប្រយ័ត្ន|មិនដែលសុំ|កុំជឿ|កុំផ្ញើ'),
    rieng: T('វីដេអូ|telegram|តេឡេក្រាម|ម្នាក់ឯង'),
    toiLay: T('មកយក(?:លុយ|ប្រាក់|កាត)|ទៅយក(?:លុយ|ប្រាក់)'),
    hoTro: T('មេរោគ|ជំនួយបច្ចេកទេស'),
    goiTenLua: T('ឆបោក|ជនខិលខូច'),
    moiChao: T('ផ្ញើ(?:ខុស|ច្រឡំ)|ច្រឡំលេខ|ស្គាល់គ្នា'),
  },
  ru: {
    khoa: K('утечк|взлом|вирус|спис(?:ан|ыв)|оформлен|попытк|заблокир|приостанов|ограничен|аресто|просроч|отключ|подозрительн|недейств'),
    nganHang: K('банк|счет|счёт|карт[аыеу]|сбер|тинькофф'),
    coQuan: K('директор|куратор|росфинмониторинг|соцфонд|пенсионн|мэр|минздрав|поликлиник|ведомств|полици|следовател|прокурат|суд(?![а-яё]{3})|фсб|центробанк|центральн\\S+ банк|налогов|мвд|тамож|пристав|госуслуг|уголовн'),
    chuyen: K('кинь|выручи|занять|до завтра|оплати|тысяч не хватает|закинь|вложив|переда(?:й|йте)|перевед|перевест|перевод|переч|оплат|скинь|скинуть|одолж|займи|внес|пополн|заплат|отправь(?:те)? (?:деньги|\\d)'),
    ma: K('код[аыу]?(?![а-яё])|кодов'),
    dua: K('сообщ|продикт|назов|пришл|отправ|скаж|перешл|введ|скрин'),
    link: K('проголосу|регистрац|вот тут|на сайте|заполн|ссылк|перейд|нажм|войд|авториз|qr'),
    kien: K('посылк|доставк|отправлени|курьер|почт'),
    phi: K('бронь|билет|комисси|залог|пошлин|предоплат|взнос|штраф|страховк|задат|госпошлин|налог'),
    soMoi: K('нов(?:ый|ого|ым) номер|телефон (?:сломал|разбил|потерял|утонул)|сменил(?:а)? номер|с чужого|номер друга'),
    nha: K('мам|пап|бабушк|дедушк|сын(?![а-яё]{2})|внук|доч'),
    viec: K('маркетплейс|отзыв|менеджер по|подработ|удален|удалён|работа на дому|ставить лайк|лайки|в день|вакансия|задани|без опыта'),
    dauTu: K('газпром|платформ|вложив|получаете от|в месяц|пассивн|акци[йи]|инвест|криптовал|доход|прибыл|гарантир|биткоин|трейд|вложен|процентов в'),
    thuong: K('положен|начислен|бесплатн|пособи|поздравля|выигр|приз|подар|розыгрыш'),
    theQua: K('подарочн\\S+ карт|карт\\S+ (?:apple|google|steam)|код с карт'),
    dieuKhien: K('удаленн\\S+ доступ|удалённ\\S+ доступ|демонстраци\\S+ экран|установите|скачайте|rustdesk|anydesk|apk'),
    anToan: K('безопасн\\S+ (?:счет|счёт)|защищенн\\S+ (?:счет|счёт)|резервн\\S+ (?:счет|счёт)|специальн\\S+ (?:счет|счёт)'),
    biMat: K('никому из|коллег\S* не|окажите полное содействие|никому не (?:говор|сообщ|рассказ)|не говори|не рассказыв|в тайне|конфиденц|не кладите трубк|тайна следствия'),
    gap: K('срочно|немедленно|сегодня|в течени|прямо сейчас|быстрее|до вечера|успе'),
    vay: K('кредит|займ|заем|без отказа|без справок'),
    hoan: K('возврат|компенсац|вернуть деньги|выплат'),
    yeu: K('любим|дорог(?:ая|ой)|люблю|военный врач|скучаю|милая'),
    matKhau: K('парол|пин-код|номер карты|cvv|cvc|паспорт|три цифры'),
    canh: K('никому не сообщайте(?: код| его| этот)|не сообщайте|не передавайте|не называйте|будьте бдительн|осторожно|если это не вы|если вы не|банк никогда|сотрудники банка не|не существует|положите трубку и|кладите трубку и|предупрежда'),
    moiChao: K('проголосу|ошиблась номером|ошибся номером|давай(?:те)? познаком|красавиц'),
    rieng: K('видеосвяз|видеозвон|telegram|телеграм|один в комнате|куратор|содействие'),
    toiLay: K('курьер(?:у|ом)? (?:заберет|заберёт|приедет|передайте)|приедет (?:наш )?(?:курьер|сотрудник|человек)|заберет|заберёт|инкассатор'),
    hoTro: K('вирус|техподдержк|служба поддержки'),
    goiTenLua: K('мошенни|обман|аферист'),
  },
  es: {
    khoa: L('no autorizado|acceso no|no reconoce|infectad\\w+|virus|hacke\\w+|retenido|expirara?|caduca\\w*|bloquead\\w+|suspendid\\w+|suspension|restringid\\w+|desactivad\\w+|inusual|sospechos\\w+|vencid\\w+|embarg\\w+|corte(?: de)?|cancelad\\w+'),
    nganHang: L('banco|bancaria|bbva|santander|cuenta|tarjeta|banca'),
    coQuan: L('imss|sunat|dian|seguro social|direccion general|ertzaintza|mossos|interpol|suministro|policia|guardia civil|fiscalia|juzgado|hacienda|agencia tributaria|sat|aduanas?|dgt|seguridad social|juez|orden de (?:arresto|captura)|demanda|multa'),
    chuyen: L('con solo \\d+|me falta\\w*|hazme|efectivo|transfier\\w+|transferir\\w*|transferencia|deposit\\w+|envi(?:a|ame|es|e|ar|arme|en) (?:dinero|\\d+|el dinero)|bizum|pag(?:a|ue|ar|arme|o|ues)|prestar(?:me)?|prestas|adelant\\w+|abon(?:ar|e|a)'),
    ma: L('codigo|codigos|clave de (?:un solo uso|verificacion)|sms de verificacion'),
    dua: L('envi(?:a|ame|eme|e|en|as|arme)|reenvi\\w+|di(?:me|game|ganos)|pas(?:a|ame|eme|arme|as)|compart(?:e|ir|a|eme)|facilit\\w+|introduz\\w+|ingres\\w+|mand\\w+|dictar\\w*|proporcion\\w+'),
    link: L('verifiq\\w+|confirm\\w+|actuali\\w+|responda|whatsapp|escrib\\w+|enlace|link|haz clic|haga clic|clic|pulse|pincha|entra en|acced\\w+|ingrese (?:a|en)|verifi(?:que|ca)|escane\\w+'),
    kien: L('paquete|envio|correos|entrega|pedido|mensajeria'),
    phi: L('tasas?|gastos de (?:envio|gestion|aduana)|comision|fianza|aranceles|impuestos?|cuota|senal|anticipo|deposito (?:previo|inicial)|tarifa|seguro previo'),
    soMoi: L('(?:nuevo|cambie de|cambiado de) (?:numero|movil|telefono|celular)|numero nuevo|(?:movil|telefono|celular)(?: \\w+){0,3} (?:roto|rompio|averiado|agua|perdido|perdi)|se me (?:ha )?(?:rompio|roto|cayo|perdio)(?: \\w+){0,3} (?:movil|telefono|celular)|guarda(?: este)? numero|adivina quien'),
    nha: L('mama|papa|abuel[ao]|hij[ao]|tia|tio|niet[ao]'),
    viec: L('trabajo (?:desde casa|online|remoto|facil)|desde casa|dar likes?|me gusta|medio tiempo|media jornada|(?:al|por) dia|diarios|sin experiencia|tareas|reclutador\\w*'),
    dauTu: L('bolsa|inteligencia artificial|opera por usted|asesor personal|saco \\d|broker|multiplic\\w+|beneficios|invert\\w+|inversion\\w*|criptomonedas?|cripto|bitcoin|rentabilidad|ganancias?|garantizad\\w+|trading|rendimiento|duplic\\w+'),
    thuong: L('seleccionad\\w+|bono|subsidio|gane|agraciad\\w+|felicidades|enhorabuena|ganador\\w*|ha ganado|ganaste|premio|sorteo|regalo|gratis'),
    theQua: L('tarjetas? (?:de )?regalo|tarjetas? (?:google play|apple|steam|amazon)|codigos? de (?:la|las) tarjetas?|rasca\\w*'),
    dieuKhien: L('acceso remoto|control remoto|compart\\w+ (?:la |tu |su )?pantalla|anydesk|teamviewer|apk|(?:instal\\w+|descarg\\w+)(?: \\w+){0,3} (?:app|aplicacion|programa)'),
    anToan: L('cuenta espejo|cuenta (?:de seguridad|segura|protegida)|cuenta (?:segura|de seguridad|protegida|de custodia)|cuenta (?:temporal|puente)'),
    biMat: L('no (?:se lo )?(?:digas|diga|cuentes|cuente|comentes|comente)(?: \\w+){0,3}|(?:en |es )?secreto|confidencial|entre nosotros|no cuelgue|no cuelgues'),
    gap: L('urgente|urgencia|inmediatamente|de inmediato|ahora mismo|hoy|\\d+ horas|cuanto antes|ultimo aviso|rapido|antes de las'),
    vay: L('prestamos?|credito|sin aval|preaprobad\\w+|sin buro'),
    hoan: L('reembolso|devolucion|indemnizacion|recuperar (?:tu|su|el) dinero'),
    yeu: L('mi amor|carino|te amo|te quiero|cielo|militar|mi vida|corazon'),
    matKhau: L('contrasena|pin|cvv|numero de (?:la )?tarjeta|clave|claves|dni|datos (?:bancarios|de la tarjeta)|credenciales'),
    canh: L('no (?:lo |la )?compart\w+|nunca (?:le |te )?(?:pedi\w+|pide|compart\w+|solicit\w+)|cuidado con|si no (?:ha sido|fuiste|fue|has) (?:usted|tu)?|no facilit\w+|desconfi\w+|cuelgue y|cuelga y|llame al numero de siempre|telefono 0\d\d|no pedimos'),
    moiChao: L('me equivoque de (?:numero|contacto)|numero equivocado|perdona,? (?:no )?(?:eres|es este)|podemos ser amigos'),
    tamLinh: L('vidente|tarot\\w*|mal de ojo|brujeria|amarre'),
    rieng: L('videollamada|whatsapp|a solas|solo en'),
    toiLay: L('pasara(?: \\w+){0,4} (?:recoger|buscar)\\w*|(?:ira|va|mandamos|enviaremos)(?: \\w+){0,5} (?:recoger|a buscar)\\w*|mensajero (?:recoger|pasar)a'),
    hoTro: L('virus|soporte tecnico|soporte de \\w+|microsoft|infectad\\w+'),
    goiTenLua: L('estafa\\w*|timo|fraudes?'),
  },
  fr: {
    khoa: L('expiration|en danger|virus|infecte\\w*|pirat\\w+|debits? (?:frauduleux|suspect)|virements? suspects?|en attente|refuse\\w*|bloque\\w*|suspend\\w*|restreint\\w*|desactive\\w*|inhabituel\\w*|suspect\\w*|expire\\w*|impaye\\w*|coup(?:e|ure)|saisie|limite\\w*'),
    nganHang: L('banque|bancaire|compte|carte|conseiller'),
    coQuan: L('service (?:fraude|des fraudes)|carte vitale|gouv|police nationale|commissariat|edf|urssaf|france travail|police|gendarmerie|tribunal|impots|dgfip|douanes?|ameli|assurance maladie|caf|antai|amende|huissier|procureur|juge|mandat|plainte|cpf'),
    chuyen: L('valid(?:er|ez)|especes|vir(?:er|ez|ement|e)|transfer\\w+|pay(?:er|ez|e|es)|regl(?:er|ez|e|ement)|envoy(?:er|ez|e)(?: \\w+){0,2} (?:argent|\\d+)|avanc(?:er|e|es)|pret(?:er|es|e)|depos(?:er|ez)|vers(?:er|ez|ement)'),
    ma: L('codes?'),
    dua: L('envo(?:ie|yer|yez|ies)(?: le| moi)?|transm\\w+|communiqu\\w+|donn(?:e|er|ez|es)|di(?:s|tes|ctez|cter)|partag\\w+|saisi\\w+|renseign\\w+|transfer\\w+|renvo\\w+'),
    link: L('commandez|completez|choisir|whatsapp|formulaire|ici|mettez a jour|lien|cliqu\\w+|connect\\w+|via|rendez vous sur|scann\\w+|mettre a jour|sur ce site'),
    kien: L('boite aux lettres|colis|livraison|chronopost|la poste|mondial relay|livreur|point relais'),
    phi: L('frais|caution|acompte|taxes?|arrhes|affranchissement|commission|depot de garantie|penalite'),
    soMoi: L('(?:nouveau|change de|changer de) (?:numero|telephone|portable)|(?:telephone|portable|tel)(?: \\w+){0,3} (?:casse|cassee|perdu|eau|tombe|hs)|enregistre(?: ce)? numero|j ai casse(?: \\w+){0,2} (?:telephone|portable|tel)|casse mon (?:telephone|portable|tel)'),
    nha: L('maman|papa|mamie|papi|papy|grand[- ]mere|fils|fille'),
    viec: L('recrutement|noter des hotels|horaires libres|depuis (?:leur|votre|ton) telephone|\\d+ ?€ ?(?:/|par) ?jour|travail (?:a domicile|a distance|facile)|a domicile|teletravail|par jour|liker|likes?|temps partiel|sans experience|taches|complement de revenu\\w*|recruteu\\w+'),
    dauTu: L('invest\\w+|placement|crypto\\w*|bitcoin|rendement|gains?|garanti\\w*|trading|doubl\\w+|benefices?|capital'),
    thuong: L('felicitations|gagn\\w+|gagnant\\w*|lot|tirage|cadeau|offert\\w*|gratuit\\w*'),
    theQua: L('cartes? cadeaux?|cartes? (?:pcs|google play|apple|steam|transcash|neosurf)|coupons?(?: \\w+)? (?:pcs|transcash|neosurf)|recharges? (?:pcs|transcash)|grattez'),
    dieuKhien: L('a distance|partag\\w+ (?:votre |ton |l )?ecran|anydesk|teamviewer|apk|(?:install\\w+|telecharg\\w+)(?: \\w+){0,3} (?:application|appli|logiciel|app)'),
    anToan: L('compte (?:miroir|securise|de securite|de protection)|compte (?:securise|de securite|sur|protege|sequestre|temporaire|technique)'),
    biMat: L('restez (?:bien )?en ligne|ne l eteignez pas|n eteignez pas|ne previens personne|n en parl\\w+|ne (?:le |la )?(?:dis|dites|parle|parlez|previens|prevenez)(?: \\w+){0,4}|secret|confidentiel\\w*|entre nous|ne raccroch\\w+'),
    gap: L('urgent\\w*|urgence|immediatement|tout de suite|aujourd hui|sous \\d+ ?h\\w*|dernier (?:rappel|avis)|vite|avant ce soir|au plus vite'),
    vay: L('prets?|credit|emprunt|sans justificatif'),
    hoan: L('vous est du|remboursement|rembours\\w+|indemnis\\w+|trop percu|recuperer (?:votre|ton|vos) (?:argent|fonds)'),
    yeu: L('mon amour|cheri\\w*|je t aime|militaire|mon coeur|tu me manques'),
    matKhau: L('carte bancaire|vos donnees|mot de passe|numero de (?:la |votre )?carte|cryptogramme|identifiants?|pin|cvv|piece d identite|coordonnees bancaires|rib'),
    canh: L('ne (?:le |la |les )?(?:communiqu\w+|partag\w+|donn\w+|transmett\w+)(?: \w+){0,2} (?:jamais|pas|a personne)|jamais|attention aux|si vous n etes pas|mefi\w+|vigilan\w+|raccrochez|composez le'),
    moiChao: L('trompe de numero|mauvais numero|on peut (?:discuter|faire connaissance)'),
    tamLinh: L('voyante?|marabout|mauvais oeil|envoutement'),
    rieng: L('whatsapp|appel video|en visio|seule? (?:chez|dans)'),
    toiLay: L('(?:coursier|collegue|agent|chauffeur)(?: \\w+){0,5} (?:recuperer|chercher|prendre)|passer(?:a)?(?: \\w+){0,3} (?:recuperer|chercher|prendre)|remett\\w+(?: \\w+){0,4} (?:coursier|agent|collegue)'),
    hoTro: L('virus|support (?:windows|microsoft|technique)|infecte\\w*|ordinateur est bloque'),
    goiTenLua: L('arnaque\\w*|escro\\w+|fraudeurs?'),
  },
  de: {
    khoa: L('festgenommen|einbruch\\w*|bande|hacker|virus|viren|fehlermeldung\\w*|infiziert|abgebucht|abbuchung|unfall|gesperrte\\w*|gesperrt|sperrung|eingeschrankt|deaktiviert|ungewohnlich\\w*|verdachtig\\w*|abgelaufen|uberfallig|mahnung|pfandung|eingefroren|ausgesetzt|abgeschaltet'),
    nganHang: L('bank|sparkasse|volksbank|konto|kontos|karte|kreditkarte|bankkonto|photo ?tan|pushtan|push tan'),
    coQuan: L('kripo|kommissar\\w*|kollege in zivil|steuer\\w*|rentenversicherung|krankenkasse|landeskriminalamt|lka|polizei|staatsanwalt\\w*|gericht|finanzamt|zoll|kriminalpolizei|interpol|europol|haftbefehl|inkasso|bundespolizei|ermittl\\w+|bussgeld|bu(?:ss|ß)geld|elster'),
    chuyen: L('bargeld|uberweisung|vorab|kostet|brauche(?: \\w+){0,3} \\d+|uberweis\\w+|bezahl\\w+|zahl(?:en|e|ung|t)|schick\\w*(?: \\w+){0,3} (?:geld|\\d+)|leihen|vorstrecken|auslegen|einzahl\\w+|geld senden|paypal'),
    ma: L('code|codes|tan|bestatigungscode|sms code|verifizierungscode'),
    dua: L('schick\\w*|send\\w*|weiterleit\\w+|mitteil\\w+|nenn\\w+|geb\\w+|gib|sag\\w*|teil\\w*(?: \\w+){0,4} mit|eingeb\\w+|durchgeb\\w+|vorles\\w+'),
    link: L('hinterleg\\w+|whatsapp|aktualisier\\w+|verifizier\\w+|link|klick\\w*|anmeld\\w+|einlogg\\w+|hier|uber folgend\\w+|scann\\w+|bestatigen sie'),
    kien: L('paket|sendung|lieferung|dhl|hermes|zustell\\w+|packchen'),
    phi: L('transport\\w*|sicherheitstransport|lizenz|gebuhr\\w*|kaution|anzahlung|zollgebuhr\\w*|versandkosten|vorkasse|provision|nachzahlung|steuern vorab|bearbeitungsgebuhr|strafe'),
    soMoi: L('neue (?:nummer|handynummer)|neuen? (?:nummer|handy)|(?:handy|telefon|display)(?: \\w+){0,3} (?:kaputt|verloren|defekt|ins wasser|runtergefallen)|alte nummer|nummer (?:speichern|abspeichern)|speicher\\w* (?:diese|die|dir)(?: \\w+)? nummer'),
    nha: L('mama|papa|mami|oma|opa|sohn|tochter|enkel\\w*|mutti'),
    viec: L('job|hotels bewerten|app tester|produkttester|nebenjob|heimarbeit|homeoffice|von zu ?hause|pro tag|taglich|minijob|liken|likes|ohne erfahrung|aufgaben'),
    dauTu: L('invest\\w+|anlage|rendite|krypto\\w*|bitcoin|gewinn(?:e|en)?|garantiert\\w*|trading|verdoppel\\w+|aktiengruppe|aktien'),
    thuong: L('anspruch|auszahlung|bonus|gluckwunsch|gewonnen|gewinner\\w*|preis|verlosung|gewinnspiel|geschenk|gratis|kostenlos'),
    theQua: L('paysafecards?|google play kart\\w+|google[- ]play[- ]kart\\w+|lesen uns die nummern|gutscheinkart\\w+|geschenkkart\\w+|gutscheine?|google play kart\\w+|apple kart\\w+|paysafe\\w*|steam kart\\w+|codes? freirubbeln|freirubbeln'),
    dieuKhien: L('fernzugriff|fernwartung|bildschirm (?:teilen|freigeben|ubertragen)|anydesk|teamviewer|apk|(?:install\\w+|herunterlad\\w+|laden sie)(?: \\w+){0,4}(?: (?:app|software|programm))?'),
    anToan: L('sicher\\w* konto|sicherheitskonto|treuhandkonto|schutzkonto|sicherheitsuberweisung'),
    biMat: L('niemand\\w*(?: \\w+){0,3} (?:sagen|erzahlen|davon)|sag(?:en)?(?: \\w+){0,3} (?:nichts|niemand\\w*)|geheim|vertraulich|unter uns|nicht auflegen|legen sie nicht auf'),
    gap: L('dringend|sofort|heute|umgehend|innerhalb|schnell|letzte (?:mahnung|erinnerung)|unverzuglich|stunden|eilig'),
    vay: L('kredit|darlehen|ohne schufa|sofortkredit'),
    hoan: L('steuererstattung|auszahlung|ruckerstattung|erstattung|entschadigung|geld zuruck'),
    yeu: L('schatz|liebling|ich liebe dich|liebe dich|soldat|vermisse dich|mein herz'),
    matKhau: L('kartendaten|bankdaten|karte hinterlegen|passwort|pin|kartennummer|cvv|prufnummer|zugangsdaten|ausweis|kontodaten|geheimzahl|kreditkartendaten'),
    canh: L('niemals|nie(?: \w+){0,4} (?:fragen|weitergeben|nach)|geben sie (?:diesen|den|ihren|ihre)(?: \w+){0,3} nicht|nicht weiter\w*|vorsicht|warnung vor|falls sie (?:das|dies|den|diese)(?: \w+){0,3} nicht|wenn sie das nicht waren|(?:einfach |sofort )?auflegen und|legen sie auf|110'),
    moiChao: L('falsche nummer|verwahlt|nummer vertauscht|kennenlernen'),
    rieng: L('videoanruf|whatsapp|allein'),
    toiLay: L('(?:holt|holen|abholen|abgeholt)(?: \\w+){0,5} ab|abhol\\w+|bote (?:kommt|holt)|(?:bargeld|schmuck|gold)(?: \\w+){0,6} (?:tasche|tute|umschlag)'),
    hoTro: L('virus|viren|microsoft support|hacker|fehlermeldung\\w*'),
    goiTenLua: L('betrug\\w*|betruger\\w*|abzocke|schockanruf\\w*'),
  },
  id: {
    khoa: L('belum padan|tidak setuju|dianggap setuju|virus|diretas|diblokir|dibekukan|ditangguhkan|dinonaktifkan|blokir|terblokir|mencurigakan|tidak biasa|kadaluarsa|kedaluwarsa|menunggak|tunggakan|diputus|disekat|digantung|dibeku\\w*'),
    nganHang: L('bank|bri|bca|mandiri|bni|maybank|rekening|akun|akaun|kartu|kad|tabungan|m-?banking'),
    coQuan: L('petugas|kantor pajak|dukcapil|coretax|ojk|bank indonesia|pln|jpj|imigresen|telkomsel|polisi|polis|polri|kejaksaan|pengadilan|mahkamah|pajak|bea cukai|kastam|bpjs|lhdn|kominfo|tilang|surat (?:tilang|panggilan)|pencucian uang|kasus|saman'),
    chuyen: L('titip dana|setoran|talangin|tf|transfer\\w*|kirim(?:kan)?(?: \\w+){0,2} (?:uang|duit|\\d+)|bayar\\w*|pinjam\\w*|setor\\w*|deposit|talangi|top ?up|bank ?in|pindahkan'),
    ma: L('kode|kod|otp|tac|kode (?:otp|verifikasi)|pin sms|angka'),
    dua: L('kirim\\w*|sebutkan|beri ?tahu|bagi\\w*|berikan|bacakan|teruskan|screenshot|masukkan|infokan|hantar\\w*|minta|kasih'),
    link: L('isi formulir|wa|whatsapp|video call|cek|perbarui|klik|tautan|link|pautan|login|buka|masuk ke|scan|undangan'),
    kien: L('paket|kiriman|kurir|pengiriman|bungkusan|parcel|ekspedisi|resi'),
    phi: L('biaya admin|dibayar di awal|tarif|biaya(?: \\w+)?|ongkir|uang muka|jaminan|admin|pajak|caj|bayaran|dp|denda|fee|cukai'),
    soMoi: L('nomor temen|nomer temen|pake nomor|pakai nomor|kecemplung|hp ku|hpku|nomor baru|ganti (?:nomor|hp|nomer)|nombor baru|nomer baru|(?:hp|telefon|telepon|handphone)(?: \\w+){0,3} (?:rusak|hilang|jatuh|rosak)|simpan nomor|masih ingat (?:aku|saya)|tukar nombor'),
    nha: L('ma|pa|mah|pah|nduk|kak|mama|papa|ibu|bapak|ayah|mak|bu|pak|nenek|kakek|anak|nak|om|tante'),
    viec: L('kerja (?:sampingan|online|dari rumah|part time|sambilan)|dari rumah|paruh waktu|per hari|sehari|lowongan|like (?:video|dan)|follow|tugas|komisi|tanpa pengalaman|freelance'),
    dauTu: L('titip dana|koperasi|dua kali cair|jadi \\d+ juta|sebulan|slot|investasi|pelaburan|untung|keuntungan|profit|kripto|crypto|saham|trading|dijamin|pasti (?:untung|cuan)|cuan|modal|berlipat'),
    thuong: L('selamat|pemenang|menang|hadiah|undian|gratis|percuma|bonus|terpilih'),
    theQua: L('voucher (?:google play|game|pulsa)|gift ?card|kartu hadiah|pulsa|kad hadiah|steam wallet'),
    dieuKhien: L('apk|instal\\w*|pasang (?:aplikasi|app)|unduh\\w*|muat turun|download|bagikan layar|share ?screen|berbagi layar|anydesk|teamviewer'),
    anToan: L('rekening (?:aman|penampung\\w*|penyelamat\\w*|negara)|akaun selamat|rekening sementara'),
    biMat: L('jangan telpon|jangan telepon|jangan matikan|jangan (?:bilang|kasih tahu|beri ?tahu|cerita|beritahu|tutup)(?: \\w+){0,3}|rahasia|rahsia|diam-?diam'),
    gap: L('segera|sekarang|hari ini|urgent|darurat|mendesak|cepat|secepatnya|\\d+ (?:jam|menit)|malam ini|kecemasan'),
    vay: L('kta|cepat cair|bunga|plafon|pinjaman|pinjol|kredit|cair|tanpa (?:agunan|jaminan|bi checking)|pinjaman peribadi'),
    hoan: L('refund|pengembalian|dikembalikan|ganti rugi|kompensasi|bansos|bantuan'),
    yeu: L('sayang|cinta|tentara|rindu|kangen|menikah'),
    matKhau: L('password|kata sandi|pin|nomor kartu|cvv|ktp|foto (?:ktp|selfie)|data (?:diri|kartu)|user ?id|kata laluan'),
    canh: L('jangan (?:berikan|bagikan|sebarkan|kongsi|dedahkan|klik|percaya)|waspada|hati-hati|tidak pernah (?:meminta|minta)|abaikan (?:jika|bila|pesan)|jika bukan anda|tutup telepon(?:nya)?|laporkan'),
    moiChao: L('salah sambung|salah kirim|boleh kenalan|maaf salah'),
    rieng: L('video call|vc|whatsapp|sendirian'),
    toiLay: L('kurir (?:akan )?(?:ambil|jemput)|petugas(?: \\w+){0,4} (?:ambil|jemput|mengambil)|datang ambil'),
    hoTro: L('virus|teknisi|diretas'),
    goiTenLua: L('penipu\\w*|scammer\\w*|modus'),
  },
  // Tiếng Anh đã có hai gói riêng; bảng này lưới thêm một lượt theo Ý, vì hai gói kia là cụm đúng thứ tự.
  en: {
    khoa: L('frozen|freeze|blocked|suspend\\w*|locked|restricted|deactivat\\w+|disconnect\\w*|cut (?:off|tonight|today)|expir\\w+|overdue|unusual|suspicious|unauthori[sz]ed|line stops|erased|deleted|infected|virus\\w*|new payee|signed in|on hold|warrant|impound\\w*|not received'),
    nganHang: L('bank|banking|account|acc|card|debit|credit|token|icloud|e-?wallet|paypal|zelle|venmo|upi'),
    coQuan: L('police|sheriff|court|irs|hmrc|ato|iras|dwp|dvla|customs|immigration|officer|federal|interpol|detective|jury|warrant|social security|medicare|dswd|home office|uscis|ministry|electricity (?:officer|board|department)'),
    chuyen: L('(?<!need to )(?<!have to )pay|payable|(?:please|must|need to|and|to) transfer|transfer (?:the|your|me|to|all|\\w+ ?\\d)|send (?:me |us )?(?:the )?(?:money|[$£€]?\\d+)|send it back|lend|loan me|borrow|wire (?:the|me|us|\\w+)|moneygram|western union|bitcoin atm|gcash|top ?up|cash only|in cash|half advance|in advance|start with'),
    ma: L('codes?|otp|one[- ]time (?:pass\\w*|code)|\\d[- ]digit (?:number|code|pin)|verification (?:number|code)|passcode'),
    dua: L('send|tell|give|forward|read|share|confirm|provide|text (?:me|us)|email me|enter|reply with|need your|register your|screenshot|let me have|show me'),
    link: L('click|tap|link|visit|log ?in|sign in|verify|apply here|rebook|register|re-?activate|cancel (?:now|at|here)|claim|scan'),
    kien: L('parcel|package|delivery|courier|shipment|customs|evri|usps|fedex|dhl|royal mail|post office|redeliver\\w*'),
    phi: L('fee|fees|stamp duty|toll|fine|deposit|tax|charge|postage|mailing fee|clearance|insurance|advance|processing|penalt\\w+|administration cost|shipping'),
    soMoi: L('new (?:number|phone)|changed (?:my )?number|phone (?:broke|is broken|died|got wet|smashed)|(?:broke|dropped|lost|smashed) my phone|temporary (?:one|number|phone)|delete the old number|friend.?s phone|this is my new|old number'),
    nha: L('mum|mom|mommy|dad|nana|nan|gran\\w*|grandpa|auntie|aunty|uncle|son|daughter|grandson|granddaughter'),
    viec: L('part[- ]time|extra income|side (?:hustle|income|job)|from (?:home|your phone)|work from home|recruiter|remote (?:job|role|work)|per day|daily (?:pay|commission)|no experience|few slots|housewives|online (?:job|task)s?|like (?:videos|posts)'),
    dauTu: L('invest(?:ing|ments?|ed|ors?)?|trading|crypto|bitcoin|btc|eth|usdt|forex|dividends?|(?:guaranteed|fixed|high|daily|weekly|monthly) returns?|profits?|node times|(?:trading|investment|crypto) platform|signals|study group|made \\d+ ?%'),
    thuong: L('congratulations|winner|you(?:.ve| have)? won|prize|lottery|jackpot|entitled to|unclaimed|never claimed|inheritance|estate|beneficiary|cost of living (?:payment|support|grant|help)|lucky number|mystery gift'),
    theQua: L('gift ?cards?|(?:google play|apple|itunes|steam|amazon|razer|vanilla)(?: gift)? (?:gift )?cards?|scratch'),
    dieuKhien: L('anydesk|teamviewer|remote (?:access|control|desktop)|connect to your (?:computer|pc|laptop|phone)|share your screen|screen ?shar\\w+|download (?:the|this|our) (?:app|tool|software)|install|apk|leave it on the screen|open your online banking'),
    anToan: L('safe account|secure (?:holding )?account|holding account|protected account|government account|safety account'),
    biMat: L('tell no ?(?:one|body)|(?:don.?t|do not|dont) (?:tell|inform|involve|let|mention|discuss|say)(?: \\w+){0,4} (?:anyone|anybody|anything|family|mum|mom|dad|husband|wife|son|daughter|kids|children|bank|teller|police|others|know|worry)|(?:don.?t|do not|dont) (?:hang up|call (?:me|him|her|them|us|the)|visit the)|keep (?:this|it) (?:between us|quiet|private|secret|confidential)|our (?:little )?secret|keep(?: \\w+){1,3} (?:a )?secret|confidential|private matter|promise (?:me )?you|email only|only person i trust|reply to this email only'),
    gap: L('urgent\\w*|immediately|now|today|tonight|within \\w+ (?:hrs?|hours?|minutes?|mins?)|in \\d+ (?:hrs?|hours?|minutes?)|\\d+ (?:hrs?|hours?|mins?|minutes?)(?: only)?|asap|fast|before \\w+|midnight|final notice|last (?:chance|day)|otherwise|straight away|hurry|expires?'),
    vay: L('loans?|pre-?approved|no credit check|bad credit|low interest'),
    hoan: L('refund\\w*|reimburse\\w*|compensation|recover (?:your|the) (?:money|funds)|lost money|overpaid|rebate'),
    yeu: L('my love|darling|honey|sweetheart|dating site|my dear|deployed|army|surgeon|widow\\w*|soulmate'),
    matKhau: L('password|pin|cvv|card (?:number|details)|user ?id|login (?:details|bank)|login|bank details|online banking|date of birth|social security number|medicare number|passport (?:photo|copy)|photo of your (?:id|card|licen[cs]e)'),
    // Tin mở đầu: nhầm số, bắt quen, rủ sang chỗ khác. Không đòi gì, nhưng là bước một của vụ dài ngày.
    moiChao: L('(?:if this isn.?t|is this (?:still )?(?:the right number|you)|mixed up (?:all )?my contacts|sorry to bother)|(?:move|chat|talk|continue|text|switch)(?: \\w+){0,4} (?:whatsapp|telegram|google chat|signal|hangouts)|do you have (?:whatsapp|telegram|google chat|signal)|(?:off|leave) this (?:dating )?(?:site|app)|(?:kindly|please) (?:tell|let) me (?:know )?the best time|would you (?:do me a|allow me)|small kindness|are you (?:home )?alone|snap me|dear (?:soul|friend|sir ?/ ?madam|consumer|beneficiary)|i.d only like to share|has anyone assisted you'),
    thanThuoc: L('(?:reverses?|cures?|melts?|eliminates?|dissolves?)(?: \\w+){0,3} (?:diabetes|cancer|arthritis|dementia|pain|cholesterol|neuropathy|blood pressure)|(?:stop|throw away|ditch|quit)(?: \\w+){0,2} (?:metformin|insulin|medication|pills|meds|statins)|doctors? (?:don.?t|do not|won.?t|hate)(?: \\w+){0,3}|hospitals would hate|ancient (?:seed|remedy|secret)|kitchen trick|miracle (?:cure|pill|remedy|treatment|drops)'),
    tamLinh: L('psychic|my vision|spirits (?:told|say|guide)\\w*|curse|late husband|dark energy|clairvoyant|tarot|your aura|(?:love|a|your|the) spell'),
    muonTk: L('(?:run|move|receive)(?: \\w+){0,3} (?:money|cash|funds|payment\\w*)(?: \\w+){0,2} (?:thru|through|into|in) your(?: \\w+)?(?: bank)? (?:acc\\w*|account)|use your (?:bank )?acc\\w*|rent your (?:bank )?account'),
    ngoaiCuaHang: L('(?:cousin|courier|mover|agent|driver|shipper|brother) (?:will|to|can) (?:pick|collect)|don.?t mind the price|many buyers|two (?:going )?spare|neighbou?r.?s (?:drive|roof)|loose tiles|drive you to the bank|half advance'),
    canh: L('never (?:trust|demand|share|ask|call|give|tell|send|request)\\w*|(?:we|bank|hmrc|irs|police|staff) (?:will |would )?(?:never|won.?t|will not|do not|don.?t) (?:ask|call|request|text|demand)|(?:do not|don.?t) (?:share|give|click|reply|forward|respond|send|pay|fall|disclose)(?: \\w+){0,3}|scam\\w*|fraudsters?|beware|be (?:aware|careful|alert)|if (?:this|it) wasn.?t you,? (?:call the number on|open|log)|ignore this|hung up|i (?:refused|deleted|blocked|reported|said no)|number on the back|warning from'),
    rieng: L('whatsapp|video call|telegram|skype|alone|speak with you|wishes to speak'),
    toiLay: L('(?:courier|officer|agent|driver|colleague)(?: \\w+){0,5} (?:collect|pick up|pick it up)|(?:hand|give)(?: \\w+){0,4} (?:cash|cards?|gold)(?: \\w+){0,3} (?:officer|courier|agent)|drive you to the bank'),
    hoTro: L('virus\\w*|infected|tech support|microsoft|apple support|windows support'),
    goiTenLua: L('put the phone down|hung up|scam\\w*|fraudsters?|fake \\w+ caller|con ?(?:man|artist)'),
  },
};

/** Từ đặc trưng để nhận ra ngôn ngữ chữ Latin; đòi ít nhất hai từ khác nhau. */
const NHAN_LATIN = {
  es: L('el|la|los|las|su|sus|tu|por|para|una|un|con|de|que|es|esta|ha|del|al|soy|hola|mi|en|se|te|le|usted|gracias|puedes|necesito|hoy|si|pero|como|muy'),
  fr: L('le|la|les|votre|vos|un|une|des|du|de|et|est|vous|pour|avec|sur|bonjour|salut|je|tu|mon|ma|ton|ce|cette|pas|ne|au|en|qui|nous|merci|c|j|d|l|n|dans|sans'),
  de: L('der|die|das|ihr|ihre|ihren|sie|ist|und|ein|eine|einen|mit|fur|bitte|ich|du|mein|meine|nicht|auf|von|zu|wurde|haben|hallo|wir|dein|bin|es|im|kannst|den|dem|noch|heute|wird|uhr|morgen|termin|danke|am|um|zum|zur|dass|sind|kommt|liebe|mal|aus|oder'),
  id: L('anda|yang|dan|di|ini|itu|untuk|dengan|dari|kami|saya|aku|tidak|ke|akan|sudah|telah|bisa|silakan|mohon|pak|bu|kak|nya|ada|sini|juga|kalau|atau|dalam|awak|sila|adalah|yg|jangan|tolong|lagi|mau|boleh|cair|tanpa|syarat|biaya|rekening|nomor|paket|nih|dong|aja|ya|besok|sore|jam|sampai|terima kasih|dana|buat'),
};
const TU_ANH = L('the|you|your|and|is|are|for|with|please|have|this|to|of|we|will|our|my|it|i|me|on|in|at|be|was|if|not|can|do|has|from|that|a');
const TU_VIET_KD = L('khong|chuyen|tien|cua|nguoi|duoc|chau|bac|anh|chi|nhe|em|ngan hang|tai khoan|quy khach|voi|cho|la|da|dang|ngay|minh|nhan|gui|giup|vao|den|trong|lich|khu vuc|duong|truoc|roi|nha|hom|bi|lam|goi|bao|tra|mua|nghin|trieu|dong|het|nay|hen|thang|ngung|cap|can|duoi|tren');
const CHU_VIET = /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/gi;

const soTuKhac = (re, s) => new Set(s.match(re) || []).size;

/** @returns {string|null} mã tiếng ('en' cho tiếng Anh), hoặc null khi là tiếng Việt hay không đủ chữ để biết. */
function nhanTieng(raw) {
  const s = String(raw || '').normalize('NFKC').toLowerCase();
  const chu = (s.match(/\p{L}/gu) || []).length;
  if (chu < 6) return null;
  const dem = (re) => (s.match(re) || []).length;
  const phan = [['ko', dem(/\p{Script=Hangul}/gu)], ['th', dem(/\p{Script=Thai}/gu)], ['km', dem(/\p{Script=Khmer}/gu)], ['ru', dem(/\p{Script=Cyrillic}/gu)]];
  const kana = dem(/[\p{Script=Hiragana}\p{Script=Katakana}]/gu);
  const han = dem(/\p{Script=Han}/gu);
  phan.push([kana >= 2 && kana * 8 >= han ? 'ja' : 'zh', han + kana]);
  phan.sort((a, b) => b[1] - a[1]);
  // Chữ Hán, Kana, Hangul mỗi chữ là một âm, nên vài chữ đã là cả câu bên cạnh một đường dẫn dài.
  if (phan[0][1] >= 4 && phan[0][1] * 5 >= chu) return phan[0][0];
  if (dem(CHU_VIET) >= 2) return null;
  const tho = boDauLatin(s).replace(/ß/g, 'ss').replace(/['’´`]/g, ' ');
  const anh = soTuKhac(TU_ANH, tho);
  const viet = soTuKhac(TU_VIET_KD, tho);
  const [ma, so] = Object.entries(NHAN_LATIN).map(([k, re]) => [k, soTuKhac(re, tho)]).sort((a, b) => b[1] - a[1])[0];
  if (so >= 3 && so > anh && so > viet) return ma;
  return anh >= 2 && anh > viet ? 'en' : null;
}

/** Tiếng khác mà cả bảng này lẫn hai gói chính đều không có: vẫn phải nói là chưa đọc được. */
function laTiengLa(raw) {
  const s = String(raw || '').normalize('NFKC').toLowerCase();
  const chu = s.match(/\p{L}/gu) || [];
  if (chu.length < 8) return false;
  if (chu.filter((c) => !/\p{Script=Latin}/u.test(c)).length * 2 > chu.length) return true;
  // Chữ Latin: có vài từ của một tiếng khác mà không từ nào là tiếng Việt, tiếng Anh. Tin ngắn không đủ để gọi tên tiếng.
  if ((s.match(CHU_VIET) || []).length > 0) return false;
  const tho = boDauLatin(s).replace(/['’´`]/g, ' ');
  return soTuKhac(TU_VIET_KD, tho) === 0 && soTuKhac(TU_ANH, tho) < 2 && Object.values(NHAN_LATIN).some((re) => soTuKhac(re, tho) >= 2);
}

const CO_LINK = /https?:\/\/|www\.|\b[a-z0-9-]+\.[a-z0-9.-]*[a-z]{2,}(?:\/|\b)/i;
/** Tên miền ghép gạch nối ("dhl-zoll…"): nơi thật hiếm khi dùng. Chưa có danh bạ nơi chính thức của từng nước, nên không coi mọi link là lạ. */
const TEN_MIEN_GHEP = /(?:https?:\/\/|www\.)?\b[a-z0-9]+(?:-[a-z0-9]+)+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/i;
const CO_TIEN = /\d[\d.,]*\s*(?:€|\$|£|₽|฿|៛|元|万|円|원|만|บาท|euros?|eur|usd|dolares|dollars?|руб|тысяч|рублей|juta|ribu|rb|rm|pesos|块|塊)|(?:[€$£¥₩฿₽]|rp\.?|rm|usd|eur)\s?\d/i;

/**
 * GHÉP Ý → TÍN HIỆU. `y` là hàm hỏi ý có mặt không, `c` là các dấu chung (link, số tiền).
 * Mỗi dòng: [mã, ý lấy làm bằng chứng, điều kiện].
 */
const GHEP = [
  ['FIN_SAFE_ACCOUNT', 'anToan', (y, c) => c.nang && y('chuyen')],
  ['CRED_OTP_SHARE', 'ma', (y, c) => c.nang && !c.maSan && y('dua')],
  ['CRED_PASSWORD_PIN', 'matKhau', (y, c) => c.nang && ((y('dua') && (y('khoa') || y('coQuan') || y('hoan') || y('thuong') || y('toiLay'))) || (c.link && (y('khoa') || y('hoan') || y('thuong'))))],
  ['DEV_REMOTE_CONTROL_APP', 'dieuKhien', (y, c) => c.nang && (y('coQuan') || y('hoan') || y('khoa') || y('matKhau') || y('hoTro'))],
  // Tệp cài ứng dụng gửi thẳng trong tin: ứng dụng thật nằm trên chợ, không ai gửi tệp .apk qua tin nhắn.
  ['DEV_REMOTE_CONTROL_APP', 'dieuKhien', (y, c) => c.tepCai],
  ['FIN_GIFT_CARD_PAYMENT', 'theQua', (y) => y('dua') || y('chuyen') || y('biMat') || y('gap')],
  ['FIN_TRANSFER_REQUEST', 'chuyen', (y, c) => c.nang && (c.tien || y('phi') || y('soMoi') || y('anToan') || y('biMat') || y('gap') || y('coQuan'))],
  ['MAN_COLD_APPROACH', 'soMoi', (y) => (y.khac ? y('nha') || y('chuyen') || y('gap') : y('nha') && y('chuyen'))],
  ['ID_FAMILY_IMPERSONATION', 'soMoi', (y) => y('nha')],
  ['ID_AUTHORITY_IMPERSONATION', 'coQuan', () => true],
  ['ID_BANK_IMPERSONATION', 'nganHang', (y) => y('khoa') || y('ma') || y('matKhau')],
  ['MAN_FEAR_THREAT', 'khoa', (y, c) => c.link || c.goi || y('link') || (y.khac && (y('gap') || y('dua') || y('coQuan') || y('phi')))],
  ['WEB_LINK_LURE', 'link', (y, c) => c.link && (y('khoa') || y('phi') || y('thuong') || y('hoan') || y('matKhau') || y('viec') || y('dauTu') || y('dieuKhien') || y('thuTuc') || ((y('kien') || y('coQuan') || y('nganHang')) && c.linkNghi))],
  ['ID_DELIVERY_IMPERSONATION', 'kien', (y, c) => y('phi') || c.link || y('coQuan')],
  ['OFF_ADVANCE_FEE', 'phi', (y, c) => y('thuong') || y('vay') || y('viec') || y('hoan') || (y('kien') && (c.link || y('khoa') || y('coQuan'))) || y('yeu') || y('dauTu')],
  ['MAN_TOO_GOOD_OFFER', 'viec', (y, c) => c.tien || y('chuyen') || y('thuong')],
  ['MAN_TOO_GOOD_OFFER', 'dauTu', (y, c) => dem2(y, ['thuong', 'viec', 'biMat', 'gap', 'link', 'yeu', 'chuyen']) >= (c.tien ? 1 : 2)],
  ['MAN_TOO_GOOD_OFFER', 'thuong', (y, c) => y('phi') || y('matKhau') || (y('link') && (c.link || y('gap')))],
  ['MAN_TOO_GOOD_OFFER', 'vay', (y) => y('phi') || (y('link') && y('gap'))],
  ['OFF_INVESTMENT_GUARANTEE', 'dauTu', (y, c) => (c.tien && (y.khac || y('link') || y('moiChao') || y('viec') || y('biMat') || y('yeu') || c.goi)) || y('thuong') || y('gap')],
  ['OFF_ROMANCE_EMERGENCY', 'yeu', (y) => y('chuyen') || y('phi') || y('dauTu')],
  ['MAN_SECRECY', 'biMat', () => true],
  // Bảng nào không có ý đứng đầu dòng thì dòng đó không nổ.
  // Cơ quan mà hẹn gọi video, bảo ra chỗ vắng, dặn giấu, đòi thẻ: cơ quan thật không làm vậy.
  ['MAN_REMOTE_OFFICIAL', 'coQuan', (y, c) => y('biMat') || y('rieng') || y('toiLay') || (y('hoan') && c.link)],
  // Người tới tận nhà lấy tiền, thẻ, vàng.
  ['FIN_CASH_COURIER', 'toiLay', (y, c) => y('coQuan') || y('nganHang') || y('khoa') || y('soMoi') || y('biMat') || (c.tien && y('gap'))],
  ['ID_TECH_SUPPORT_IMPERSONATION', 'hoTro', (y, c) => y.khac || c.goi || (c.nang && y('dieuKhien'))],
  ['MAN_FEAR_THREAT', 'khoa', (y) => y.khac && y('hoTro')],
  // Vay mà trả phí trước, hoặc trả khoản cũ bằng tiền mặt trước.
  ['MAN_TOO_GOOD_OFFER', 'vay', (y) => y('chuyen') && (y('phi') || y('thuong'))],
  ['FIN_FRIEND_LOAN', 'soMoi', (y) => y('chuyen') && (y('biMat') || y('gap'))],
  ['MAN_COLD_APPROACH', 'moiChao', () => true],
  ['MAN_COLD_APPROACH', 'viec', (y) => y('soMoi') || y('moiChao')],
  ['MAN_HEALTH_MIRACLE_CLAIM', 'thanThuoc', () => true],
  ['MAN_SPIRITUAL_PRESSURE', 'tamLinh', () => true],
  ['FIN_ACCOUNT_OPENING_FOR_OTHERS', 'muonTk', () => true],
  ['MAN_TOO_GOOD_OFFER', 'muonTk', () => true],
  ['FIN_DEPOSIT_UNSEEN', 'ngoaiCuaHang', (y) => y('chuyen') || y('gap')],
  ['MAN_URGENCY', 'gap', (y, c) => c.link || y('khoa') || y('biMat') || y('soMoi') || y('thuong') || y('vay') || y('viec') || y('dauTu') || y('yeu')],
];
/**
 * TIẾNG ANH CHỈ LẤY NHỮNG MÃ NÀY. Hai gói tiếng Anh đã lo phần còn lại; đo trên 5.000 tin tiếng Anh đã mở (28/12/2026) thì
 * các mã khác (khẩn cấp, xưng ngân hàng, giao hàng, đòi chuyển tiền…) ghép theo ý nổ gần như ngang nhau ở tin lừa và tin lành.
 */
const MA_TIENG_ANH = new Set(['CRED_PASSWORD_PIN', 'MAN_FEAR_THREAT', 'DEV_REMOTE_CONTROL_APP', 'MAN_SECRECY', 'MAN_REMOTE_OFFICIAL',
  'MAN_TOO_GOOD_OFFER', 'ID_TECH_SUPPORT_IMPERSONATION', 'OFF_INVESTMENT_GUARANTEE', 'FIN_ACCOUNT_OPENING_FOR_OTHERS', 'MAN_SPIRITUAL_PRESSURE',
  'FIN_DEPOSIT_UNSEEN', 'MAN_HEALTH_MIRACLE_CLAIM', 'OFF_ROMANCE_EMERGENCY', 'FIN_CASH_COURIER', 'MAN_COLD_APPROACH']);
/** Bài dài (mô tả việc làm, thư, bản ghi cuộc gọi) có đủ mọi ý nằm rải rác, ghép lại không nói lên gì. */
const ANH_DAI_NHAT = 700;
/** Mô tả việc làm có khuôn, và bản ghi hai người đang nói chuyện: không phải một tin nhắn. */
const TIN_KHUON = /^\s*(?:job )?title:|\blocation:[^]*\bdescription:|\b(?:receiver|customer):/i;
const dem2 = (y, ds) => ds.filter((k) => y(k)).length;

const GOI_SO = /(?:call|contact|ring|dial|phone|whatsapp|致电|联系|聯繫|문의|전화|電話|โทร|ទូរស័ព្ទ|звон|llam|appel|anruf|ruf|hubungi|telepon|wa)[^.\n]{0,40}\d[\d ()-]{6,}/i;
/** Tin MANG SẴN mã ("mã của bạn là 291745") là tin gửi mã, không phải tin đòi mã. */
const MA_SAN = /(?<![\d.,])\d{4,8}(?![\d.,]\d|\d)[^.\n]{0,14}(?:code|otp|kode|codigo|код|番号|コード|验证码|驗證碼|รหัส|កូដ|tan)|(?:code|otp|kode|código|codigo|код|番号|コード|번호|码|碼|รหัส|កូដ|tan)[^.\n\d]{0,24}\d{4,8}(?!\d)/i;
const RU_RIENG = /telegram|whatsapp|\bline\b|zalo|wechat|微信|qq|kakao|카톡|카카오|signal|シグナル|テレグラム|텔레그램|ไลน์|តេឡេក្រាម|@[a-z0-9_]{4,}/i;
const KHONG_CO = /(?!)/g;

/** Lời đòi còn lại sau khi cắt các câu cảnh giác. Có đòi thật thì cả tin vẫn được soi. */
const CAT_CAU = /[.!?。！？\n;；]+|(?<=[\u0e00-\u0e7f]) {1,}(?=[\u0e00-\u0e7f])|។/;

/**
 * @param {string} raw  tin gốc
 * @param {boolean} [coLinkLa]  tin dẫn tới link KHÔNG chính thức (`link-la.js`)
 * @returns {{tieng: string|null, tinHieu: Array<{id:string, quote:string, start:number, end:number}>}}
 */
function soiTiengNuocNgoai(raw, coLinkLa = CO_LINK.test(String(raw || ''))) {
  const tieng = nhanTieng(raw);
  if (!tieng) return { tieng: laTiengLa(raw) ? 'khac' : null, tinHieu: [] };
  if (tieng === 'en' && (String(raw).length > ANH_DAI_NHAT || TIN_KHUON.test(raw))) return { tieng, tinHieu: [] };
  const goc = String(raw).normalize('NFKC').toLowerCase();
  const latin = ['en', 'es', 'fr', 'de', 'id'].includes(tieng);
  const chu = (latin ? boDauLatin(goc).replace(/ß/g, 'ss') : goc).replace(/['’´`]/g, ' ');
  const bang = TIENG[tieng];
  const khop = (re, s) => { re.lastIndex = 0; const m = re.exec(s); re.lastIndex = 0; return m; };

  // Câu mang lời dặn cảnh giác thì chữ trong câu đó không tính là lời đòi. Câu khác trong tin vẫn soi như thường.
  const cau = chu.split(CAT_CAU).filter((x) => x && x.trim());
  const soi = cau.filter((x) => !khop(bang.canh, x)).join(' \n ');
  if (!soi.trim()) return { tieng, tinHieu: [] };
  /*
   * Bài cảnh báo thật nêu thủ đoạn ở câu này, gọi tên "lừa đảo" ở câu khác. Bỏ qua cả tin CHỈ KHI nó không có gì để
   * kéo người đọc đi: không link lạ, không rủ sang ứng dụng nhắn tin. Có một trong hai thì chữ "lừa đảo" không che được gì.
   */
  if (!coLinkLa && !RU_RIENG.test(goc) && khop(bang.goiTenLua || KHONG_CO, chu) && khop(bang.canh, chu)) return { tieng, tinHieu: [] };

  const nho = {};
  const y = (k) => (nho[k] ??= (bang[k] && khop(bang[k], soi)) || false);
  y.khac = tieng !== 'en';   // tiếng Anh đã có hai gói riêng, lượt này chỉ lấy tổ hợp chặt
  // Mã nặng (đưa mã, đưa mật khẩu, điều khiển máy) có thể đẩy thẳng lên mức cao, nên tiếng Anh, vốn có hai gói riêng, chỉ lấy khi tin không có lời dặn cảnh giác nào.
  const c = { tepCai: /\.apk\b/i.test(goc), nang: y.khac || !(khop(bang.canh, chu) || khop(bang.goiTenLua, chu)), maSan: MA_SAN.test(goc), goi: GOI_SO.test(goc), link: coLinkLa, linkNghi: coLinkLa && TEN_MIEN_GHEP.test(goc), tien: CO_TIEN.test(goc) };
  const ra = new Map();
  for (const [ma, chinh, dk] of GHEP) {
    if (ra.has(ma) || (tieng === 'en' && !(c.nang && MA_TIENG_ANH.has(ma)))) continue;
    const m = y(chinh);
    if (!m || !dk(y, c)) continue;
    const o = Math.max(0, chu.indexOf(m[0]));
    ra.set(ma, { id: ma, quote: m[0], start: o, end: o + m[0].length });
  }
  return { tieng, tinHieu: [...ra.values()] };
}

/**
 * Tin KHÔNG phải tiếng Việt, tiếng Anh: bộ luật chỉ có bảng ý, hoặc không có gì. Lượt không có AI thì phải nói ra (§4.3).
 */
function laTinNuocNgoai(raw) {
  const t = nhanTieng(raw);
  return t ? t !== 'en' : laTiengLa(raw);
}

module.exports = { soiTiengNuocNgoai, nhanTieng, laTinNuocNgoai, TIENG };
