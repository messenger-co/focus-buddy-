import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { MANAGE_PATH } from "./line";
import { readOnline } from "./server";
import "./site.css";

/** On the home page of a manager: the way to their tools, and how many people are there. */
export default function ManagerCard() {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let here = true;
    readOnline().then(
      ({ people }) => here && setCount(new Set(people.map((one) => one.account ?? one.visit)).size),
      () => {},
    );
    return () => {
      here = false;
    };
  }, []);
  return (
    <Link className="mg-door" to={MANAGE_PATH} data-ground="night">
      <ShieldCheck size={26} aria-hidden="true" />
      <span>
        <strong>Quản lý trang</strong>
        <small>{count === null ? "Ai đang ở đây, nhắn cả trang, mời, xếp lớp" : `${count} người đang ở đây. Nhắn cả trang, mời, xếp lớp.`}</small>
      </span>
      <ArrowRight size={20} className="ui-go" aria-hidden="true" />
    </Link>
  );
}
