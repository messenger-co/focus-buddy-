import { useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Download,
  FileCheck2,
  HardDriveDownload,
  Upload,
  X,
} from "lucide-react";
import { Fold } from "../ui/Fold";
import {
  BACKUP_CATEGORIES, backupOverwriteCount, exportLocalBackup,
  MAX_BACKUP_BYTES, parseLocalBackup, restoreLocalBackup,
  type BackupPreview, type BackupCategory,
} from "./localBackup";
import "./localBackup.css";
import { locale } from "./language";
import { useSay } from "./reader";

const friendly=(reason:unknown,fallback:string)=>
  reason instanceof Error?reason.message:fallback;

/** Private transfer panel. File contents never leave the browser. */
export default function LocalBackup() {
  const say = useSay();
  const fileInput=useRef<HTMLInputElement>(null);
  const requestIndex=useRef(0);
  const [includeChat,setIncludeChat]=useState(false);
  const [raw,setRaw]=useState("");
  const [preview,setPreview]=useState<BackupPreview|null>(null);
  const [overwrite,setOverwrite]=useState(0);
  const [confirming,setConfirming]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [failed,setFailed]=useState(false);

  function feedback(text:string,isError=false){
    setMessage(text);
    setFailed(isError);
  }
  function download(){
    try{
      const backup=exportLocalBackup(localStorage,includeChat);
      const data=JSON.stringify(backup,null,2);
      const url=URL.createObjectURL(new Blob([data],{type:"application/json;charset=utf-8"}));
      const a=document.createElement("a");
      a.href=url;
      a.download="focus-buddy-backup-"+new Date().toISOString().slice(0,10)+".json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),1000);
      feedback("Đã chuẩn bị tệp sao lưu. Hãy giữ tệp ở nơi riêng tư.");
    }catch(reason){
      feedback(friendly(reason,"Không thể sao lưu dữ liệu trên thiết bị."),true);
    }
  }
  function inspect(content:string,withHistory:boolean) {
    const result=parseLocalBackup(content,withHistory);
    // Browser privacy settings may block localStorage completely.
    const count=backupOverwriteCount(localStorage,result.backup);
    setPreview(result);
    setOverwrite(count);
    return result;
  }
  async function pickFile(file:File|undefined){
    if(!file)return;
    const ticket=++requestIndex.current;
    setBusy(true);
    setRaw("");
    setPreview(null);
    setConfirming(false);
    feedback("");
    try{
      if(!file.name.toLowerCase().endsWith(".json"))
        throw new Error("Hãy chọn tệp .json từ Focus Buddy.");
      if(file.size>MAX_BACKUP_BYTES)
        throw new Error("Tệp sao lưu vượt giới hạn 4 MB.");
      const content=await file.text();
      if(ticket!==requestIndex.current)return;
      inspect(content,includeChat);
      setRaw(content);
      feedback("Đã kiểm tra bản sao lưu. Chưa thay đổi dữ liệu trên thiết bị.");
    }catch(reason){
      if(ticket===requestIndex.current){
        setPreview(null);
        feedback(friendly(reason,"Không thể đọc tệp sao lưu."),true);
      }
    }finally{
      if(ticket===requestIndex.current)setBusy(false);
      if(fileInput.current)fileInput.current.value="";
    }
  }
  function changeChat(next:boolean){
    setIncludeChat(next);
    setConfirming(false);
    if(!raw)return;
    try{
      inspect(raw,next);
      feedback(next?"Đã đưa lịch sử AI được lưu vào bản xem trước.":"Đã bỏ lịch sử AI khỏi bản xem trước.");
    }catch(reason){
      setPreview(null);
      feedback(friendly(reason,"Không thể xem dữ liệu chat."),true);
    }
  }
  function restore(){
    if(!raw||!preview||busy||!confirming)return;
    setBusy(true);
    try{
      // Parse again immediately before writing, using the selected consent state.
      const selection=parseLocalBackup(raw,includeChat);
      const count=restoreLocalBackup(localStorage,selection.backup);
      feedback(`Đã khôi phục ${count} mục. Đang tải lại trang để cập nhật dữ liệu.`);
      window.location.reload();
    }catch(reason){
      setConfirming(false);
      feedback(friendly(reason,"Không thể khôi phục bản sao lưu."),true);
    }finally{
      setBusy(false);
    }
  }

  return (
      <Fold title="Sao lưu và chuyển máy" icon={<HardDriveDownload size={21}/>}>
        <section className="st-part" aria-label="Sao lưu và khôi phục dữ liệu">
          <p>{say("Tải dữ liệu của em thành một tệp, rồi khôi phục trên máy khác.")}</p>
          <div className="ui-actions">
            <button className="ui-btn" data-kind="line" type="button" onClick={download} disabled={busy}>
              <Download size={17}/> Tải bản sao lưu
            </button>
            <button className="ui-btn" data-kind="line" type="button" disabled={busy}
              onClick={()=>fileInput.current?.click()}>
              <Upload size={17}/> Chọn tệp để khôi phục
            </button>
            <input ref={fileInput} className="st-file" type="file" hidden
              accept=".json,application/json" aria-label="Tệp sao lưu JSON"
              onChange={event=>{void pickFile(event.target.files?.[0]);}}/>
          </div>
          <label className="st-tick">
            <input type="checkbox" className="ui-tick" checked={includeChat}
              onChange={event=>changeChat(event.target.checked)}/>
            Kèm hội thoại với trợ lý đã lưu
          </label>
          <div className="st-fine">
            <p>
              Tệp gồm tiến trình học, điểm trò chơi, phòng học 3D, chủ đề, nhạc và nhật ký trên máy này.
              Dữ liệu trên mạng không nằm trong tệp.
            </p>
            <p>
              {say("Trong tệp có thể có tên hiển thị và ghi chú riêng của em, nhưng không có khóa đăng nhập. Đừng đăng tệp lên mạng hay gửi cho người lạ.")}
            </p>
          </div>
          <div className="st-live">
      {busy&&<p role="status">Đang xử lý dữ liệu trên thiết bị…</p>}
      {preview&&(
        <div className="st-preview" role="group" aria-label="Xem trước bản sao lưu">
          <div className="st-preview-head">
            <FileCheck2 size={20}/>
            <div>
              <strong>{preview.itemCount} mục có thể khôi phục</strong>
              <small>Ngày tạo: {new Date(preview.createdAt).toLocaleString(locale)}</small>
            </div>
          </div>
          <div className="st-grid">
            {(Object.keys(BACKUP_CATEGORIES) as BackupCategory[]).map(category=>{
              const count=preview.categories.find(group=>group.category===category)?.count||0;
              return (
                <span key={category} className={count?"has-data":"no-data"}>
                  {count?<Check size={13}/>:<X size={13}/>}
                  {BACKUP_CATEGORIES[category]}: {count}
                </span>
              );
            })}
          </div>
          <p>
            {overwrite} mục sẽ thay thế dữ liệu đang có trong trình duyệt; các mục
            khác được giữ nguyên. {preview.containsChat&&!includeChat
              ?"Lịch sử AI trong tệp đang được bỏ qua.":""}
          </p>
          {!confirming?(
            <button className="ui-btn" type="button"
              disabled={busy} onClick={()=>setConfirming(true)}>
              Xem xác nhận khôi phục
            </button>
          ):(
            <div className="st-confirm" role="group"
              aria-label="Xác nhận ghi đè dữ liệu">
              <AlertTriangle size={19}/>
              <p>
                Khôi phục {preview.itemCount} mục và ghi đè {overwrite} mục đang có?
                Hãy sao lưu dữ liệu hiện tại trước khi tiếp tục.
              </p>
              <div className="ui-actions">
                <button className="ui-btn" data-kind="line" type="button"
                  onClick={()=>setConfirming(false)} disabled={busy}>Hủy</button>
                <button className="ui-btn" type="button"
                  onClick={restore} disabled={busy}>Xác nhận khôi phục</button>
              </div>
            </div>
          )}
        </div>
      )}
      {message&&<p role={failed?"alert":"status"}
        className="st-msg" data-bad={failed||undefined}>{message}</p>}
    </div>
        </section>
      </Fold>
  );
}
