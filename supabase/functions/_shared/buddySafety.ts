/**
 * Words Buddy never says or answers: profanity, slurs and drug terms, in
 * Vietnamese (with and without diacritics) and English. Shared by the chat
 * function (student questions) and buddy-voice (text sent for speech).
 *
 * Word edges are Unicode-aware: a plain \b only knows ASCII letters, so words
 * that start or end with a Vietnamese letter (đm, đéo, địt…) never matched.
 */
export const BUDDY_UNSAFE_RE =
  /(?<![\p{L}\p{N}_])(?:đm|dm|đmm|dmm|đcm|dcm|vcl|vkl|vl|đéo|deo|địt|dit|cặc|cac|lồn|lon|đĩ|buồi|chó\s*đẻ|mẹ\s*mày|fuck|shit|bitch|cunt|n+[i1!|]+g{2,}(?!l)[\p{L}\p{N}@]*|faggot|retard|weed|cannabis|marijuana|cocaine|heroin|meth|ecstasy|cần\s*sa|ma\s*túy|ma\s*tuy|thuốc\s*lắc|shisha|bóng\s*cười|vape|pod\s*chill)(?![\p{L}\p{N}_])/iu;
