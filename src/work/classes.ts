import { createContext } from "react";
import type { JoinedClass } from "../streak/server";

/**
 * The classes of the student who is signed in, so that a photo can be sent to one of them. Null for
 * everybody else: a guest, a teacher, a site without a server, and until the server has answered.
 */
export const MyClasses = createContext<readonly JoinedClass[] | null>(null);

/** The person a photo goes to, as the student knows them. */
export const recipient = (one: Pick<JoinedClass, "name" | "teacher">) => `${one.teacher || "thầy cô"}, lớp ${one.name}`;
