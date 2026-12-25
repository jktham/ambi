
/** widen 'as const' to primitive type */
export type ToPrimitive<T> = 
    T extends string ? string :
        T extends number ? number :
            T extends null ? null :
                T extends undefined ? undefined :
                    T extends boolean ? boolean :
                        T extends bigint ? bigint :
                            T extends symbol ? symbol :
                                {
                                    [K in keyof T]: ToPrimitive<T[K]>;
                                };
