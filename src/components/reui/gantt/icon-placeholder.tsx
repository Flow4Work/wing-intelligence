import * as React from 'react'
import {CalendarIcon,CheckIcon,ChevronDownIcon,ChevronLeftIcon,ChevronRightIcon,GripVerticalIcon,MinusIcon,PlusIcon,RepeatIcon,Circle} from 'lucide-react'
const icons={CalendarIcon,CheckIcon,ChevronDownIcon,ChevronLeftIcon,ChevronRightIcon,GripVerticalIcon,MinusIcon,PlusIcon,RepeatIcon}
export function IconPlaceholder({lucide,tabler,hugeicons,phosphor,remixicon,...props}:React.SVGProps<SVGSVGElement>&{lucide:string;tabler?:string;hugeicons?:string;phosphor?:string;remixicon?:string}){
 const Icon=icons[lucide as keyof typeof icons]||Circle;
 return <Icon {...props}/>
}