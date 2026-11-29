# Reloj de Lamport en Java

## Qué hace
Simula 3 servidores que se mandan entre 3 y 5 mensajes. Cada servidor tiene
un `LamportClock` (AtomicLong) y aplica la regla:

- Evento local o envío: `L = L + 1`
- Recepción de mensaje con reloj remoto `R`: `L = max(L, R) + 1`

## Por qué la salida respeta la causalidad

La regla de Lamport garantiza la **propiedad de la flecha causal**:

> Si el evento A ocurrió antes que el evento B (A → B), entonces L(A) < L(B).

Se prueba por casos sobre la definición de "A → B":

1. **Mismo proceso, A antes que B.** Como cada evento local incrementa L en 1,
   L(B) = L(A) + k con k ≥ 1, así que L(B) > L(A).
2. **A es un envío de P a Q, B es la recepción en Q.** El envío hace L = L(A)
   y lo manda. Al recibir, Q calcula `max(L_Q, L(A)) + 1`, que es
   estrictamente mayor que L(A). Así L(B) > L(A).
3. **Transitividad.** Si A → C → B, se aplica 1 y 2 en cadena y se concluye
   L(A) < L(C) < L(B).

Por eso, cuando en la salida vemos que un mensaje sale con L=2 y llega con
L=3, sabemos que la recepción es causalmente posterior al envío, aunque los
relojes físicos de las máquinas estuvieran desfasados.

## Lo que Lamport NO garantiza
El recíproco no vale: L(A) < L(B) **no** implica A → B. Dos eventos
concurrentes pueden tener relojes distintos sin relación causal. Para
distinguir concurrencia de causalidad hacen falta **relojes vectoriales**.

## Salida del código

Primero se compila y después se ejecuta main.

![SalidaLamportCLK](salidaCLK.jpeg)