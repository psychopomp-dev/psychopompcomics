import type { TargetAndTransition, Variants } from 'framer-motion';

type VariantDelay = 'delay' | 'delayXl';
type VariantDirection = 'left' | 'right' | 'up' | 'down';

interface VariantFactoryOptions {
	delay?: VariantDelay;
	direction?: VariantDirection;
}

const FadeIn: Variants = {
	hidden: {
		opacity: 0,
		x: 0,
		y: 0,
	},
	visible: {
		opacity: 1,
		x: 0,
		y: 0,
		transition: {
			duration: 0.3,
			type: 'tween',
		},
	},
};

function VariantFactory(
	base: Variants,
	options?: VariantFactoryOptions
): Variants {
	const hidden = { ...(base.hidden as TargetAndTransition) };
	const baseVisible = base.visible as TargetAndTransition;
	const visible: TargetAndTransition = {
		...baseVisible,
		transition: { ...baseVisible.transition },
	};

	if (options?.delay === 'delay') {
		visible.transition = { ...visible.transition, delay: 0.5 };
	} else if (options?.delay === 'delayXl') {
		visible.transition = { ...visible.transition, delay: 1 };
	}

	if (options?.direction === 'left') {
		hidden.x = '10rem';
	} else if (options?.direction === 'right') {
		hidden.x = '-10rem';
	} else if (options?.direction === 'down') {
		hidden.y = '-10rem';
	} else if (options?.direction === 'up') {
		hidden.y = '10rem';
	}

	return { hidden, visible };
}

const FadeInDelay = VariantFactory(FadeIn, { delay: 'delay' });
const FadeInDelayXl = VariantFactory(FadeIn, { delay: 'delayXl' });
const FadeInLeft = VariantFactory(FadeIn, { direction: 'left' });
const FadeInRight = VariantFactory(FadeIn, { direction: 'right' });
const FadeInUp = VariantFactory(FadeIn, { direction: 'up' });
const FadeInDown = VariantFactory(FadeIn, { direction: 'down' });
const FadeInLeftDelay = VariantFactory(FadeIn, {
	delay: 'delay',
	direction: 'left',
});
const FadeInRightDelay = VariantFactory(FadeIn, {
	delay: 'delay',
	direction: 'right',
});
const FadeInUpDelay = VariantFactory(FadeIn, {
	delay: 'delay',
	direction: 'up',
});
const FadeInDownDelay = VariantFactory(FadeIn, {
	delay: 'delay',
	direction: 'down',
});
const FadeInLeftDelayXl = VariantFactory(FadeIn, {
	delay: 'delayXl',
	direction: 'left',
});
const FadeInRightDelayXl = VariantFactory(FadeIn, {
	delay: 'delayXl',
	direction: 'right',
});
const FadeInUpDelayXl = VariantFactory(FadeIn, {
	delay: 'delayXl',
	direction: 'up',
});
const FadeInDownDelayXl = VariantFactory(FadeIn, {
	delay: 'delayXl',
	direction: 'down',
});

export {
	FadeIn,
	FadeInDelay,
	FadeInDelayXl,
	FadeInLeft,
	FadeInUp,
	FadeInDown,
	FadeInRight,
	FadeInLeftDelay,
	FadeInUpDelay,
	FadeInDownDelay,
	FadeInRightDelay,
	FadeInLeftDelayXl,
	FadeInRightDelayXl,
	FadeInUpDelayXl,
	FadeInDownDelayXl,
};
