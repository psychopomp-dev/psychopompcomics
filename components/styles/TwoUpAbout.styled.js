import { TwoUpContainer, TwoUp } from './TwoUp.styled';
import CoreTeam from './CoreTeam.styled';

export default function TwoUpAbout() {
	return (
		<TwoUpContainer $divided>
			<TwoUp>
				<h3>About Psychopomp Comics</h3>
				<p>
					Psychopomp Comics started with a few friends making comics together.
					You can read those stories here, along with newer work like The Mists
					Remember, based on our Curse of Strahd campaign.
				</p>
			</TwoUp>
			<TwoUp>
				<h3 className='text-center'>Core Team</h3>
				<CoreTeam />
			</TwoUp>
		</TwoUpContainer>
	);
}
