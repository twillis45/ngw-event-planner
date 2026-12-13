## 2026-12-10 neu-sent-tokens: sending in the depth look (canvas SD4, SD2, SD0), behind ?neu=1
- What went out (SD4): each guest in InviteSentRecord is a pressed-in token with a green done light, words in ink. Only real recipients; the board's round initials grid is not copied, the existing name, channel and reply status stay.
- Hold to send (SD2): the main invite Send key ("Send to N by email", InviteToTheList) fills over 600 ms (HoldToSend.jsx) and then calls the same send handler. A tap shows "Hold to send". Enter, Space and screen-reader activation still send; reduced motion keeps the hold without the fill. Off the flag the button is unchanged.
- Test: hostv2/test/sendingIsTokensAndAHold.test.mjs.
