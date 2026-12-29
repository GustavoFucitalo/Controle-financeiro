"use client";

import { useId, useRef } from "react";

/** Botão "Excluir" que pede confirmação em uma janela do app. */
export default function DeleteButton({
  question,
  detail,
  disabled,
  onConfirm,
}) {
  const id = useId();
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const close = () => dialogRef.current.close();

  return (
    <>
      <button
        type="button"
        className="btn danger small"
        disabled={disabled}
        onClick={() => {
          dialogRef.current.showModal();
          // Começa no "Cancelar": um Enter sem querer não exclui nada.
          cancelRef.current.focus();
        }}
      >
        Excluir
      </button>
      <dialog
        ref={dialogRef}
        className="confirm"
        aria-labelledby={id}
        // O clique no fundo chega como clique na própria janela.
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className="confirm-body">
          <h3 id={id}>{question}</h3>
          {detail && <p className="muted">{detail}</p>}
          <div className="actions">
            <button
              ref={cancelRef}
              type="button"
              className="btn ghost"
              onClick={close}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn danger-solid"
              onClick={() => {
                close();
                onConfirm();
              }}
            >
              Excluir
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
